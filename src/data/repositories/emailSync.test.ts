import { expect, test, vi } from 'vitest';
import { createInitialState } from '../../domain/moments';
import { createSupabaseMomentsRepository } from './supabaseMomentsRepository';

const { storage, client } = vi.hoisted(() => {
  const items = new Map<string,string>();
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
  client.auth.getSession.mockResolvedValue({data:{session:{user:{id:'one'}}}});
  client.from.mockReturnValue({select: () => ({eq: () => ({maybeSingle: async () => ({data:null})})})});
  await storage.setItem('moments-state-v1', JSON.stringify(state));
  const first = createSupabaseMomentsRepository()!;
  expect(await first.load('one', state)).toMatchObject(state);
  client.rpc.mockResolvedValueOnce({error:{code:'offline'}});
  await expect(first.save(state)).rejects.toThrow(/pending/);
  const restored = createSupabaseMomentsRepository()!;
  const loaded = await restored.load();
  expect(loaded).toMatchObject(state);
  client.rpc.mockResolvedValueOnce({data:'v1'});
  await restored.save(loaded);
  await restored.save(loaded);
  expect(client.rpc).toHaveBeenCalledTimes(2);
  client.rpc.mockResolvedValueOnce({error:{code:'PT409'}});
  await expect(restored.save({...loaded,userName:'Changed'})).rejects.toThrow(/Newer/);
  expect(client.rpc.mock.lastCall?.[1].p_base).toBe('v1');
  client.auth.getSession.mockResolvedValue({data:{session:{user:{id:'two'}}}});
  await expect(restored.save(loaded)).rejects.toThrow(/session changed/);
  expect(await storage.getItem('moments-state-v1:two:sync')).toBeNull();
});
