import { expect, test, vi } from 'vitest';
import type { MomentsState } from '../../domain/types';
import { createInitialState, recordTakeAMoment } from '../../domain/moments';
import { createSupabaseMomentsRepository } from './supabaseMomentsRepository';

const { storage, client } = vi.hoisted(() => {
  const items = new Map<string, string>();
  const storage = {
    getItem: async (key: string) => items.get(key) ?? null,
    setItem: async (key: string, value: string) => items.set(key, value),
    removeItem: async (key: string) => items.delete(key),
  };
  const client = {
    auth: { getSession: vi.fn() },
    from: vi.fn(),
    rpc: vi.fn(),
  };
  return { storage, client };
});
vi.mock('@react-native-async-storage/async-storage', () => ({ default: storage }));
vi.mock('../../infrastructure/supabase/client', () => ({ createSupabaseClient: () => client }));

test('offline import survives restart and retries with its original revision', async () => {
  const state = { ...createInitialState(), userName: 'Cloud', xp: 222, bannerId: 'lily' };
  client.auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'one' } } } });
  client.from.mockReturnValue({
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }),
  });
  await storage.setItem('moments-state-v1', JSON.stringify(state));
  const first = createSupabaseMomentsRepository()!;
  expect(await first.load('one', state)).toMatchObject(state);
  client.rpc.mockResolvedValueOnce({ error: { code: 'offline' } });
  await expect(first.save(state)).rejects.toThrow(/pending/);
  const restored = createSupabaseMomentsRepository()!;
  const loaded = await restored.load();
  expect(loaded).toMatchObject(state);
  client.rpc.mockResolvedValueOnce({ data: 'v1' });
  await restored.save(loaded);
  await restored.save(loaded);
  expect(client.rpc).toHaveBeenCalledTimes(2);
  client.rpc.mockResolvedValueOnce({ error: { code: 'PT409' } });
  await expect(restored.save({ ...loaded, userName: 'Changed' })).rejects.toThrow(/Newer/);
  expect(client.rpc.mock.lastCall?.[1].p_base).toBe('v1');
  client.auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'two' } } } });
  await expect(restored.save(loaded)).rejects.toThrow(/session changed/);
  expect(await storage.getItem('moments-state-v1:two:sync')).toBeNull();
});

function fixture(id: string, invite?:boolean) {
  const cloud = { state: createInitialState(), revision: 1, offline: false };
  client.auth.getSession.mockResolvedValue({ data: { session: { user: { id } } } });
  client.from.mockImplementation((table) => ({
    select: () => ({
      eq: () =>
        table === 'roster_v2_badges' ? {data:[{badge:'companion-lily',earned_at:'2026-12-31'}]} : table === 'moment_badges'
          ? { data: invite===undefined ? [] : [{badge:'companion-wisp',earned_at:'2026-12-31'}] }
          : {
              maybeSingle: async () =>
                cloud.offline
                  ? { error: { code: 'offline' } }
                  : {
                      data: {
                        state_json: JSON.parse(JSON.stringify(cloud.state)),
                        updated_at: 'r' + cloud.revision,
                      },
                    },
            },
    }),
  }));
  client.rpc.mockReset().mockImplementation(async (_name, args) => {
    if (cloud.offline) return { error: { code: 'offline' } };
    if (_name==='has_confirmed_invite') return {data:invite};
    if (args.p_base !== 'r' + cloud.revision) return { error: { code: 'PT409' } };
    cloud.state = JSON.parse(JSON.stringify(args.p_state));
    // Model the server's independent cooldown and XP decision.
    cloud.state.xp = 55;
    return { data: 'r' + ++cloud.revision };
  });
  return cloud;
}

test('pending phone history survives logout and a different desktop revision without duplicate XP', async () => {
  const id = 'mobile',
    cloud = fixture(id);
  recordTakeAMoment(cloud.state, 'shared');
  const device = createSupabaseMomentsRepository()!;
  const local = await device.load(id);
  local.companion = 'hi5fan';
  local.bannerId = 'bloom';
  local.achievements.push({ id: 'companion-hi5fan', title: 'Hi5Fan', unlockedAt: new Date().toISOString() });
  for (let i = 0; i < 5; i++) recordTakeAMoment(local, 'phone' + i);
  cloud.offline = true;
  await expect(device.save(local)).rejects.toThrow(/pending/);
  await device.checkpoint!(id, local);
  client.auth.getSession.mockResolvedValue({ data: { session: null } });
  expect((await device.load()).activityRecords).toHaveLength(0);
  cloud.offline = false;
  for (let i = 0; i < 4; i++) recordTakeAMoment(cloud.state, 'pc' + i);
  cloud.revision++;
  cloud.state.unlocked70K = true;
  client.auth.getSession.mockResolvedValue({ data: { session: { user: { id } } } });
  const reopened = createSupabaseMomentsRepository()!;
  const merged = await reopened.load(id);
  expect(merged).toMatchObject({
    companion: 'hi5fan',
    bannerId: 'bloom',
    unlocked70K: true,
    lifetimeStats: { checkIns: 10 },
  });
  expect(merged.activityRecords).toHaveLength(10);
  expect(merged.dayActivities[0].checkInCount).toBe(10);
  expect(await storage.getItem('moments-state-v1:mobile:before-reconcile')).toBeTruthy();
  await reopened.sync!(merged, false, () => true);
  expect(client.rpc.mock.lastCall?.[1].p_base).toBe('r2');
  await storage.removeItem('moments-state-v1:mobile:sync'); // simulate a clean second device
  const desktop = await createSupabaseMomentsRepository()!.load(id);
  expect(desktop.breathAttempts).toHaveLength(10);
  expect(desktop.xp).toBe(55);
  expect(desktop.companion).toBe('hi5fan');
  expect(desktop.bannerId).toBe('bloom');
});

test('live conflict rebases once, verifies authoritative XP and polls without writing again', async () => {
  const cloud = fixture('race');
  const repo = createSupabaseMomentsRepository()!;
  let current = await repo.load('race');
  const accept = (s: MomentsState) => {
    current = s;
    return true;
  };
  recordTakeAMoment(cloud.state, 'desktop');
  cloud.state.bannerId = 'sol';
  cloud.revision++;
  current = { ...current, companion: 'cloud', xp: 111 };
  recordTakeAMoment(current, 'phone');
  await repo.sync!(current, false, accept);
  expect(client.rpc.mock.calls.map((c) => c[1].p_base)).toEqual(['r1', 'r2']);
  await repo.sync!(current, false, accept);
  expect(current).toMatchObject({
    bannerId: 'sol',
    companion: 'cloud',
    xp: 55,
    lifetimeStats: { checkIns: 2 },
  });
  cloud.state.userName = 'Updated';
  cloud.revision++;
  await repo.sync!(current, true, accept);
  expect(current.userName).toBe('Updated');
  await repo.sync!(current, true, accept);
  expect(client.rpc).toHaveBeenCalledTimes(2);
});

test('a stale refresh cannot advance the base or checkpoint under a different user', async () => {
  const cloud = fixture('owner');
  const repo = createSupabaseMomentsRepository()!;
  const local = await repo.load('owner');
  cloud.revision++;
  cloud.state.bannerId = 'luna';
  await expect(repo.sync!(local, true, () => false)).rejects.toThrow(/deferred/);
  await expect(repo.save({ ...local, userName: 'New' })).rejects.toThrow(/Newer/);
  expect(client.rpc.mock.lastCall?.[1].p_base).toBe('r1');
  await expect(repo.checkpoint!('different', local)).rejects.toThrow();
  expect(await storage.getItem('moments-state-v1:different:sync')).toBeNull();
});

test('storage failure blocks sign-out checkpoint', async () => {
  fixture('quota');
  const repo = createSupabaseMomentsRepository()!;
  const local = await repo.load('quota');
  const write = vi.spyOn(storage, 'setItem').mockRejectedValueOnce(new Error('Full'));
  await expect(repo.checkpoint!('quota', { ...local, userName: 'Unsaved' })).rejects.toThrow('Full');
  write.mockRestore();
});

test('an older upload cannot erase a newer practice queued during network delay', async () => {
  const id = 'slow';
  fixture(id);
  const repo = createSupabaseMomentsRepository()!;
  const local = await repo.load(id);
  const first = { ...local, userName: 'First' };
  await repo.stage!(id, first);
  const latest = { ...first, userName: 'Later' };
  await repo.stage!(id, latest);
  await repo.sync!(first, false, () => true);
  const reopened = createSupabaseMomentsRepository()!;
  expect((await reopened.load(id)).userName).toBe('Later');
});

test.each([false,true])('Wisp requires confirmed referral despite legacy ledger entry (%s)',async invite=>{
 const id='invite-'+invite;
 fixture(id,invite);
 const state=await createSupabaseMomentsRepository()!.load(id);
 expect(state.achievements.some(a=>a.id==='companion-wisp')).toBe(invite);
 expect(state.achievements.some(a=>a.id==='referral-confirmed')).toBe(invite);
});

test('upgraded cloud saves never restore legacy companion grants', async () => {
  const cloud = fixture('new-roster',false);
  cloud.state.rosterVersion = 2;
  cloud.state.achievements = [{id:'companion-sol',title:'Sol',unlockedAt:'2026-12-31'}];
  const state = await createSupabaseMomentsRepository()!.load('new-roster');
  expect(state.achievements.map(a=>a.id)).toEqual(['companion-lily']);
});
