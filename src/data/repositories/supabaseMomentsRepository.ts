import { catalog } from '../../domain/achievements';
import { hydrateLegacyState } from '../../domain/moments';
import type { MomentsState } from '../../domain/types';
import { createSupabaseClient } from '../../infrastructure/supabase/client';
import { buildProgressionActivitySyncPayloads } from './progressionSync';
import { createLocalMomentsRepository } from './localMomentsRepository';
import type { MomentsRepository } from './momentsRepository';

function isAnonymousUser(user: { is_anonymous?: boolean | null } | null | undefined) {
  return Boolean(user?.is_anonymous);
}

async function ensureSupabaseUser(client: NonNullable<ReturnType<typeof createSupabaseClient>>) {
  const { data: sessionData } = await client.auth.getSession();
  if (sessionData.session?.user) return sessionData.session.user;

  const { data, error } = await client.auth.signInAnonymously();
  if (error || !data.user) return null;
  return data.user;
}

export async function loadRemoteState(client: NonNullable<ReturnType<typeof createSupabaseClient>>) {
  const user = await ensureSupabaseUser(client);
  if (!user) return null;

  const { data, error } = await client
    .from('moments_state')
    .select('state_json')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data?.state_json) return null;

  const state = hydrateLegacyState(data.state_json as MomentsState);
  // Reconcile against the immutable server ledger when the migration is present.
  const ledger = await client.from('moment_badges').select('badge,earned_at,amount').eq('user_id', user.id);
  if (!ledger.error && ledger.data) {
    const names = new Map(catalog.map((a) => [a.id, a.title]));
    for (const row of ledger.data) {
      if (!state.achievements.some((a) => a.id === row.badge))
        state.achievements.push({
          id: row.badge,
          title: names.get(row.badge) ?? row.badge,
          unlockedAt: row.earned_at,
        });
    }
  }
  return state;
}

async function saveRemoteState(
  client: NonNullable<ReturnType<typeof createSupabaseClient>>,
  state: MomentsState,
) {
  const user = await ensureSupabaseUser(client);
  if (!user) return;

  const authUser = user as {
    id: string;
    email?: string | null;
    phone?: string | null;
    app_metadata?: { provider?: string };
    is_anonymous?: boolean | null;
  };

  const profilePayload = {
    id: authUser.id,
    display_name: state.userName || 'Guest',
    provider: isAnonymousUser(authUser)
      ? 'guest'
      : authUser.phone
        ? 'phone'
        : (authUser.app_metadata?.provider ?? 'guest'),
    timezone: state.timeZone || 'UTC',
    is_guest: isAnonymousUser(authUser),
    email: authUser.email ?? null,
    phone: authUser.phone ?? null,
    guest_source_id: isAnonymousUser(authUser) ? authUser.id : null,
  };

  const { error: profileError } = await client.from('profiles').upsert(profilePayload);
  if (profileError) throw profileError;

  for (const payload of buildProgressionActivitySyncPayloads(state)) {
    const { error: activityError } = await client.rpc('record_progression_activity', {
      p_activity_type: payload.activityType,
      p_source_id: payload.sourceId,
      p_validated_duration_minutes: payload.validatedDurationMinutes,
    });
    if (activityError) throw activityError;
  }

  const { error: stateError } = await client.from('moments_state').upsert({
    user_id: authUser.id,
    state_json: state,
  });
  if (stateError) throw stateError;
  const { error: badgeError } = await client.rpc('evaluate_moments_badges', {
    p_mode: state.badgeMode ?? null,
    p_start: state.activeSessionId ?? null,
    p_companion: state.companion ?? null,
  });
  if (badgeError) throw badgeError;
}

export function createSupabaseMomentsRepository(): MomentsRepository | null {
  const client = createSupabaseClient();
  if (!client) return null;

  let unavailable: string | undefined;
  const storage = async () => {
    const current = (await client.auth.getSession()).data.session?.user;
    const owner = current?.id;
    return createLocalMomentsRepository(owner ? 'moments-state-v1:' + owner : 'moments-state-v1');
  };

  return {
    mode: 'supabase',
    async load() {
      try {
        const remote = await loadRemoteState(client);
        if (remote) return remote;
      } catch {
        // Do not overwrite an unread remote profile with a blank fallback.
        unavailable = (await client.auth.getSession()).data.session?.user.id;
      }
      const local = await storage();
      return local.load();
    },
    async save(state: MomentsState) {
      const local = await storage();
      await local.save(state);
      const user = (await client.auth.getSession()).data.session?.user;
      if (user && unavailable === user.id) throw Error('Reconnect before saving');
      await saveRemoteState(client, state);
    },
  };
}
