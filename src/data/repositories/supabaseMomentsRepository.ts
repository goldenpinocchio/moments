import { upgradeRoster } from '../../domain/upgradeRoster';
import { reconcileDevices, stampChanges } from '../../domain/reconcileDevices';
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
const outbox = (id: string) => keyFor(id) + ':outbox';
const conflict = 'Newer progress exists on another device. Your changes are saved here separately.';

export function createSupabaseMomentsRepository(): MomentsRepository | null {
  const client = createSupabaseClient();
  if (!client) return null;
  let owner: string | undefined;
  let base: string | null | undefined;
  let pending = false;
  let previous = '';
  let snapshot: MomentsState | undefined;
  let needsRead = false;
  let lastEmail = '';
  // Device writes have their own queue so a slow network request cannot
  // delay recording a second practice. Never clear a newer queued edit.
  let disk = Promise.resolve();
  let staged: MomentsState | undefined;
  const edits = new WeakMap<MomentsState, MomentsState>();
  function enqueue(task: () => Promise<void>) {
    const result = disk.then(task);
    disk = result.catch(() => {});
    return result;
  }
  function stage(id: string, state: MomentsState) {
    if (owner !== id) return Promise.reject(Error('Account changed.'));
    staged = stampChanges(staged ?? snapshot ?? state, state);
    edits.set(state, staged);
    const serialized = JSON.stringify({ state: staged, base, pending: true });
    return enqueue(() => AsyncStorage.setItem(outbox(id), serialized));
  }
  function acknowledge(id: string, state: MomentsState) {
    if (!staged || fingerprint(staged) !== fingerprint(state)) return;
    staged = undefined;
    return enqueue(() => AsyncStorage.removeItem(outbox(id)));
  }

  async function identity() {
    const { data, error } = await client!.auth.getSession();
    if (error) throw error;
    return data.session?.user.id;
  }

  async function readCloud(id: string) {
    const { data, error } = await client!
      .from('moments_state')
      .select('state_json,updated_at')
      .eq('user_id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    if (!data.state_json || !data.updated_at) throw Error('Incomplete cloud response.');
    const state = hydrateLegacyState(data.state_json);
    const upgraded = state.rosterVersion === 2;
    const ledger = await client!.from(upgraded ? 'roster_v2_badges' : 'moment_badges').select('badge,earned_at').eq('user_id', id);
    if (ledger.error) throw ledger.error;
    const invitation = upgraded || ledger.data.some((r:{badge:string})=>r.badge==='companion-wisp')
      ? await client!.rpc('has_confirmed_invite') : {data:false,error:null};
    if(invitation.error) throw invitation.error;
    if (upgraded) {
      // A pre-upgrade grant must never reappear after a cloud refresh.
      const ids = new Set(ledger.data.map((row: {badge:string}) => row.badge));
      state.achievements = state.achievements.filter(a => ids.has(a.id) || a.id === 'referral-confirmed');
      state.xpEvents = state.xpEvents.filter(e => e.type !== 'achievement' || ids.has(e.sourceId));
    }
    if(invitation.data && !state.achievements.some(a=>a.id==='referral-confirmed'))
      state.achievements.push({id:'referral-confirmed',title:'Friend joined',unlockedAt:data.updated_at});
    if(!invitation.data && !state.achievements.some(a=>a.id==='referral-confirmed'))
      state.achievements=state.achievements.filter(a=>a.id!=='companion-wisp');
    if (invitation.data && !state.achievements.some(a => a.id === 'companion-wisp'))
      state.achievements.push({id:'companion-wisp',title:'Wisp',unlockedAt:data.updated_at});
    for (const row of ledger.data) {
      if(row.badge==='companion-wisp' && !invitation.data)continue;
      if (!state.achievements.some((a) => a.id === row.badge)) {
        state.achievements.push({
          id: row.badge,
          unlockedAt: row.earned_at,
          title: catalog.find((a) => a.id === row.badge)?.title ?? row.badge,
        });
      }
    }
    return { state, revision: data.updated_at as string };
  }

  async function backup(id: string, cached: Cache) {
    const key = keyFor(id) + ':before-reconcile';
    if (!(await AsyncStorage.getItem(key))) await AsyncStorage.setItem(key, JSON.stringify(cached));
  }

  async function load(expected?: string, transfer?: MomentsState) {
    const id = await identity();
    if (expected && id !== expected) throw Error('Session changed. Reopen Moments.');
    if (!id) {
      owner = undefined;
      pending = false;
      return createLocalMomentsRepository().load();
    }
    await disk;
    const raw = (await AsyncStorage.getItem(outbox(id))) ?? (await AsyncStorage.getItem(cacheKey(id)));
    const cached: Cache | undefined = raw ? JSON.parse(raw) : undefined;
    const fallback = cached?.state ?? (await createLocalMomentsRepository(keyFor(id)).load());
    let state = fallback;
    let revision = cached?.base;
    let dirty = cached?.pending ?? false;
    try {
      const cloud = await readCloud(id);
      if (cloud && cached && dirty && cloud.revision !== cached.base) {
        await backup(id, cached);
        state = reconcileDevices(cloud.state, hydrateLegacyState(cached.state));
        revision = cloud.revision;
      } else if (!dirty) {
        revision = cloud?.revision ?? null;
        if (cloud) {
          state = cloud.state;
          // A device must not resume a different device's reward screens.
          state.receipt = cached?.state.receipt;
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
    if ((await identity()) !== id) throw Error('Session changed. Reopen Moments.');
    await AsyncStorage.setItem(cacheKey(id), JSON.stringify({ state, base: revision, pending: dirty }));
    if (transfer && state === transfer) {
      // Keep the original guest snapshot as a recovery copy, outside the active guest slot.
      await AsyncStorage.setItem(keyFor(id) + ':import', JSON.stringify(transfer));
      await AsyncStorage.removeItem(guestKey);
    }
    // The selected snapshot is now durable in the main account cache.
    staged = undefined;
    await AsyncStorage.removeItem(outbox(id));
    snapshot = state;
    needsRead = true;
    owner = id;
    base = revision;
    pending = dirty;
    lastEmail = (await client!.auth.getSession()).data.session?.user.email ?? '';
    previous = dirty || !revision ? '' : fingerprint(state);
    return hydrateLegacyState(state);
  }

  function fingerprint(state: MomentsState) {
    // Postgres JSONB key order differs from the browser's insertion order.
    return JSON.stringify({ ...state, currentTimeIso: undefined, changedAt: undefined }, (_, v) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((key) => [key, v[key]]),
          )
        : v,
    );
  }

  async function save(state: MomentsState) {
    const id = await identity();
    if (id !== owner) throw Error('Your session changed. Reopen Moments.');
    if (!id) return createLocalMomentsRepository().save(state);
    const signature = fingerprint(state);
    const email = (await client!.auth.getSession()).data.session?.user.email ?? '';
    if (!pending && signature === previous && email === lastEmail) return;
    state = edits.get(state) ?? stampChanges(snapshot ?? state, state);
    snapshot = state;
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
    needsRead = true;
    base = result.data;
    previous = signature;
    lastEmail = email;
    pending = false;
    await AsyncStorage.setItem(key, JSON.stringify({ state, base, pending }));
  }

  // Called only after the serialized save queue drains. Refuse to sign out
  // if the latest account snapshot cannot be read back from device storage.
  async function checkpoint(id: string, state: MomentsState) {
    await disk;
    if (id !== owner || (await identity()) !== id) throw Error('Account changed.');
    const raw = await AsyncStorage.getItem(cacheKey(id));
    const stored: Cache | null = raw ? JSON.parse(raw) : null;
    if (!stored || fingerprint(stored.state) !== fingerprint(state)) {
      const safe = stampChanges(snapshot ?? state, state);
      await AsyncStorage.setItem(cacheKey(id), JSON.stringify({ state: safe, base, pending: true }));
      const verified = await AsyncStorage.getItem(cacheKey(id));
      if (!verified || fingerprint(JSON.parse(verified).state) !== fingerprint(state))
        throw Error('Could not verify local backup.');
    }
    // The verified cache is the latest UI state, even if an older write failed.
    await AsyncStorage.removeItem(outbox(id));
    staged = undefined;
  }

  async function sync(state: MomentsState, poll: boolean, accept: (next: MomentsState) => boolean) {
    const id = owner;
    if (!id) throw Error('Account not loaded.');
    let collision = false;
    try {
      await save(state);
    } catch (error) {
      if (!(error instanceof Error && error.message === conflict)) throw error;
      collision = true;
    }
    if (!collision) await acknowledge(id, state);
    if (!snapshot || (!poll && !collision && !needsRead)) return;
    if (poll && !collision && !needsRead) {
      const head = await client!.from('moments_state').select('updated_at').eq('user_id', id).maybeSingle();
      if (head.error || !head.data) throw Error('Cloud check pending.');
      if (head.data.updated_at === base) return;
    }
    const cloud = await readCloud(id);
    if (!cloud || (await identity()) !== id || owner !== id) throw Error('Cloud check pending.');
    if (collision) await backup(id, { state: snapshot, base, pending: true });
    const local = snapshot;
    if (state.rosterVersion === 2 && cloud.state.rosterVersion !== 2) upgradeRoster(cloud.state);
    const next = collision ? reconcileDevices(cloud.state, local) : cloud.state;
    next.receipt = state.receipt;
    next.activeScreen = state.activeScreen;
    // An in-flight read must never advance the write revision underneath a newer local edit.
    if (collision || fingerprint(next) !== fingerprint(state)) {
      if (!accept(next)) throw Error('Refresh deferred.');
    }
    base = cloud.revision;
    if (staged && fingerprint(staged) === fingerprint(state)) staged = undefined;
    snapshot = next;
    previous = fingerprint(next);
    needsRead = false;
    pending = collision;
    await AsyncStorage.setItem(cacheKey(id), JSON.stringify({ state: next, base, pending }));
    // The accepted state is now also queued by React. A second race leaves
    // the merged cache pending and will be retried against the newer revision.
    if (collision) {
      await save(next);
      await acknowledge(id, state);
    }
  }

  return { mode: 'supabase', load, save, stage, sync, checkpoint };
}
