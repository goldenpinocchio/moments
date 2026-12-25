import AsyncStorage from '@react-native-async-storage/async-storage';
import { catalog } from '../../domain/achievements';
import { hydrateLegacyState } from '../../domain/moments';
import type { MomentsState } from '../../domain/types';
import { createSupabaseClient } from '../../infrastructure/supabase/client';
import { createLocalMomentsRepository } from './localMomentsRepository';
import type { MomentsRepository } from './momentsRepository';

type Cache = { state: MomentsState; base?: string | null; pending: boolean };
const guestKey = 'moments-state-v1';
const keyFor = (id: string) => guestKey + ':' + id;
const cacheKey = (id: string) => keyFor(id) + ':sync';
const conflict = 'Newer progress exists on another device. Your changes are saved here separately.';

export function createSupabaseMomentsRepository(): MomentsRepository | null {
  const client = createSupabaseClient();
  if (!client) return null;
  let owner: string | undefined;
  let base: string | null | undefined;
  let pending = false;
  let previous = '';
  let lastEmail = '';

  async function identity() {
    const { data, error } = await client!.auth.getSession();
    if (error) throw error;
    return data.session?.user.id;
  }

  async function load(expected?: string, transfer?: MomentsState) {
    const id = await identity();
    if (expected && id !== expected) throw Error('Session changed. Reopen Moments.');
    if (!id) {
      owner = undefined;
      pending = false;
      return createLocalMomentsRepository().load();
    }
    const raw = await AsyncStorage.getItem(cacheKey(id));
    const cached: Cache | undefined = raw ? JSON.parse(raw) : undefined;
    const fallback = cached?.state ?? await createLocalMomentsRepository(keyFor(id)).load();
    let state = fallback;
    let revision = cached?.base;
    let dirty = cached?.pending ?? false;
    try {
      const { data, error } = await client!.from('moments_state')
        .select('state_json,updated_at').eq('user_id', id).maybeSingle();
      if (error) throw error;
      if (!dirty) {
        revision = data?.updated_at ?? null;
        if (data) {
          state = hydrateLegacyState(data.state_json);
          const ledger = await client!.from('moment_badges').select('badge,earned_at').eq('user_id', id);
          if (ledger.error) throw ledger.error;
          for (const row of ledger.data) {
            if (!state.achievements.some(a => a.id === row.badge)) {
              state.achievements.push({ id: row.badge, unlockedAt: row.earned_at,
                title: catalog.find(a => a.id === row.badge)?.title ?? row.badge });
            }
          }
        } else if (transfer && !cached) {
          state = transfer;
          dirty = true;
        }
      }
    } catch {
      if (expected && !cached && !transfer) throw Error('Reconnect and reopen Moments to load your account.');
      revision = cached?.base;
      state = transfer && !cached ? transfer : fallback;
      dirty = cached?.pending ?? true;
    }
    if (await identity() !== id) throw Error('Session changed. Reopen Moments.');
    await AsyncStorage.setItem(cacheKey(id), JSON.stringify({ state, base: revision, pending: dirty }));
    if (transfer && state === transfer) {
      // Keep the original guest snapshot as a recovery copy, outside the active guest slot.
      await AsyncStorage.setItem(keyFor(id) + ':import', JSON.stringify(transfer));
      await AsyncStorage.removeItem(guestKey);
    }
    owner = id;
    base = revision;
    pending = dirty;
    lastEmail = (await client!.auth.getSession()).data.session?.user.email ?? '';
    previous = dirty || !revision ? '' : fingerprint(state);
    return hydrateLegacyState(state);
  }

  function fingerprint(state: MomentsState) {
    return JSON.stringify({ ...state, currentTimeIso: undefined });
  }

  async function save(state: MomentsState) {
    const id = await identity();
    if (id !== owner) throw Error('Your session changed. Reopen Moments.');
    if (!id) return createLocalMomentsRepository().save(state);
    const signature = fingerprint(state);
    const email = (await client!.auth.getSession()).data.session?.user.email ?? '';
    if (!pending && signature === previous && email === lastEmail) return;
    pending = true;
    const key = cacheKey(id);
    await AsyncStorage.setItem(key, JSON.stringify({ state, base, pending }));
    if (base === undefined) {
      const remote = await client!.from('moments_state').select('updated_at').eq('user_id', id).maybeSingle();
      if (remote.error) throw remote.error;
      if (remote.data) throw Error(conflict);
      base = null;
    }
    const result = await client!.rpc('save_moments', { p_owner: id, p_base: base, p_state: state });
    if (result.error?.code === 'PT409') throw Error(conflict);
    if (result.error || !result.data) throw Error('Saved on this device. Cloud sync pending.');
    base = result.data;
    previous = signature;
    lastEmail = email;
    pending = false;
    await AsyncStorage.setItem(key, JSON.stringify({ state, base, pending }));
  }

  return { mode: 'supabase', load, save };
}
