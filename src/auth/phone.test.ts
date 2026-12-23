import { test, vi, expect } from 'vitest';
vi.mock('../infrastructure/supabase/client', () => ({ createSupabaseClient: () => null }));
vi.mock('../data/repositories/supabaseMomentsRepository', () => ({ loadRemoteState: vi.fn() }));
import { phoneFlow } from './phone';
import type { SupabaseClient } from '@supabase/supabase-js';
test('guest upgrade verifies the same identity and existing sign-in never creates a user', async () => {
  const auth = {
    getSession: async () => ({ data: { session: { user: { id: 'guest', is_anonymous: true } } } }),
    updateUser: vi.fn(async () => ({})),
    signInWithOtp: vi.fn(async () => ({})),
    verifyOtp: vi.fn(async () => ({ data: { user: { id: 'guest', is_anonymous: false } } })),
  };
  const phone = phoneFlow({ auth } as unknown as SupabaseClient);
  await phone.send('test', true);
  expect(auth.updateUser).toHaveBeenCalledWith({ phone: 'test' });
  await phone.verify('test', 'test', true);
  expect(auth.verifyOtp).toHaveBeenCalledWith({ phone: 'test', token: 'test', type: 'phone_change' });
  auth.verifyOtp.mockResolvedValue({ data: { user: { id: 'other', is_anonymous: false } } });
  await expect(phone.verify('test', 'test', true)).rejects.toThrow();
  await phone.send('test', false);
  expect(auth.signInWithOtp).toHaveBeenCalledWith({ phone: 'test', options: { shouldCreateUser: false } });
});
