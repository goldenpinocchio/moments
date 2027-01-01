import { afterEach, expect, test, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { emailFlow, normalizeEmail } from './email';
vi.mock('../infrastructure/supabase/client', () => ({ createSupabaseClient: () => null }));

const email = 'guest@example.com';
const verified = { id: 'user', email, email_confirmed_at: 'confirmed', created_at: '2025-01-01' };
function setup(user?: object) {
  const auth = {
    getSession: vi.fn().mockResolvedValue({ data: { session: user ? { user } : null } }),
    updateUser: vi.fn().mockResolvedValue({}),
    signInWithOtp: vi.fn().mockResolvedValue({}),
    verifyOtp: vi.fn().mockResolvedValue({ data: { user: verified } }),
  };
  return { auth, flow: emailFlow({ auth, rpc: async()=>({data:true}) } as unknown as SupabaseClient) };
}
afterEach(() => { vi.useRealTimers(); });

test.each([true, false])('email OTP with signup=%s protects existing accounts', async signup => {
  const { flow, auth } = setup();
  await flow.send(email, signup);
  expect(auth.signInWithOtp).toHaveBeenCalledWith({ email, options: expect.objectContaining({ shouldCreateUser: signup }) });
  expect((await flow.verify(email, '123456')).fresh).toBe(false);
  expect(auth.verifyOtp).toHaveBeenCalledWith({ email, token: '123456', type: 'email' });
});
test.each([{ is_anonymous: true }, { phone: 'legacy' }])('link retains identity %o', async identity => {
  const { flow, auth } = setup({ ...identity, id: 'user' });
  await flow.send(email, true);
  expect(auth.updateUser).toHaveBeenCalledWith({ email });
  expect((await flow.verify(email, '123456')).linked).toBe(true);
  expect(auth.verifyOtp).toHaveBeenCalledWith({ email, token: '123456', type: 'email_change' });
});
test('rejects identity mismatch and email conflicts', async () => {
  const { flow, auth } = setup({ id: 'other', is_anonymous: true });
  auth.updateUser.mockResolvedValueOnce({ error: { code: 'email_exists' } });
  await expect(flow.send(email, true)).rejects.toThrow(/already/);
  await flow.send(email, true);
  await expect(flow.verify(email, '123456')).rejects.toThrow(/confirm/);
});
test('resend cooldown, malformed input, wrong and expired codes', async () => {
  vi.useFakeTimers();
  const { flow, auth } = setup();
  expect(() => normalizeEmail('invalid')).toThrow();
  await flow.send(email, true);
  await expect(flow.send(email, true)).rejects.toThrow(/wait/);
  await expect(flow.verify(email, '123')).rejects.toThrow(/six/);
  auth.verifyOtp.mockResolvedValueOnce({error: {}}).mockResolvedValueOnce({error: {code:'otp_expired'}});
  await expect(flow.verify(email, '123456')).rejects.toThrow(/digits/);
  vi.advanceTimersByTime(2000);
  await expect(flow.verify(email, '123456')).rejects.toThrow(/expired/);
  vi.advanceTimersByTime(58000);
  await flow.send(email, true);
  expect(auth.signInWithOtp).toHaveBeenCalledTimes(2);
});

test('only an account created by this signup can receive local progress', async () => {
  const { flow, auth } = setup();
  await flow.send(email, true);
  const marker = auth.signInWithOtp.mock.calls[0][0].options.data;
  auth.verifyOtp.mockResolvedValueOnce({ data: { user: { ...verified, user_metadata: marker } } });
  expect((await flow.verify(email, '123456')).fresh).toBe(true);
});

test('friend ID belongs to signup only',async()=>{
 const {auth,flow}=setup();
 const id='abbcd123-1234-1234-1234-123456789abc';
 await expect(flow.send(email,true,'bad!')).rejects.toThrow('Account ID');
 expect(auth.signInWithOtp).not.toHaveBeenCalled();
 await flow.send(email,true,' '+id.toUpperCase()+' ');
 expect(auth.signInWithOtp.mock.calls[0][0].options.data.moments_inviter).toBe(id);
 const login=setup();
 await login.flow.send(email,false,id);
 expect(login.auth.signInWithOtp.mock.calls[0][0].options.data).toBeUndefined();
});

test('custom inviter is checked before signup and nonexistent IDs are rejected',async()=>{
 const {auth}=setup();
 const rpc=vi.fn().mockResolvedValueOnce({data:false}).mockResolvedValueOnce({data:true});
 const flow=emailFlow({auth,rpc} as unknown as SupabaseClient);
 await expect(flow.send(email,true,'NoSuchFriend')).rejects.toThrow('not found');
 expect(auth.signInWithOtp).not.toHaveBeenCalled();
 await flow.send(email,true,'LittleCloud');
 expect(rpc).toHaveBeenLastCalledWith('valid_inviter',{candidate:'littlecloud'});
 expect(auth.signInWithOtp.mock.calls[0][0].options.data.moments_inviter).toBe('littlecloud');
});
