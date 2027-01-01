import { accountIdPattern, validCustomId } from './userId';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseClient } from '../infrastructure/supabase/client';

export const digits = 6;
export function normalizeEmail(input: string) {
  const email = input.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))
    throw Error('Enter a valid email address.');
  return email;
}

export function emailFlow(client: SupabaseClient | null) {
  let pending: { email: string; owner?: string; signup: boolean; started: number } | undefined;
  let resendAt = 0;
  let verifyAt = 0;
  let attempts = 0;
  async function current() {
    const session = await client?.auth.getSession();
    if (session?.error) throw Error('Reconnect to check your session.');
    return session?.data.session?.user;
  }
  return {
    current,
    remaining: () => Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)),
    async send(input: string, signup: boolean, friendId = '') {
      const inviter=signup ? friendId.trim().toLowerCase() : '';
      if(inviter && !accountIdPattern.test(inviter) && !validCustomId(inviter))
        throw Error('Enter a custom ID or full Account ID, or leave it blank.');
      const email = normalizeEmail(input);
      if (!client) throw Error('Email is unavailable in this guest preview.');
      if (Date.now() < resendAt) throw Error('Please wait a minute before requesting another code.');
      const user = await current();
      if (user && !user.is_anonymous && (!signup || user.email || !user.phone))
        throw Error('Sign out before switching accounts.');
      const owner = signup ? user?.id : undefined;
      if(inviter && inviter===user?.id) throw Error('Use a friend’s Account ID, not your own.');
      if(inviter){
        const {data,error}=await client.rpc('valid_inviter',{candidate:inviter});
        if(error)throw Error('Could not check the referral. Reconnect and try again.');
        if(!data)throw Error('Friend ID not found. Check the ID or leave it blank.');
      }
      const referral = inviter ? {moments_inviter:inviter} : {};
      const started = pending?.email === email && pending.signup === signup ? pending.started : Date.now();
      const { error } = owner
        ? await client.auth.updateUser({ email, ...(inviter ? {data:referral} : {}) })
        : await client.auth.signInWithOtp({ email, options: {
            shouldCreateUser: signup,
            // This import marker identifies the registration attempt, never an auth credential.
            ...(signup ? { data: { moments_registration: started, ...referral } } : {}),
          } });
      if (error) {
        if (error.status === 429) {
          resendAt = Date.now() + 60000;
          throw Error('Too many requests. Wait a minute and try again.');
        }
        if (['email_exists','identity_already_exists','user_already_exists'].includes(error.code ?? ''))
          throw Error('That email already has an account. Sign in to open it separately.');
        throw Error('Could not send a code. Check your connection and email address, then try again.');
      }
      pending = { email, owner, signup, started };
      resendAt = Date.now() + 60000;
      attempts = 0;
    },
    async verify(input: string, token: string) {
      const email = normalizeEmail(input);
      const request = pending;
      if (!client || !request || request.email !== email) throw Error('Request a new code for this email.');
      if (!/^\d{6}$/.test(token)) throw Error('Enter all six digits from the email.');
      if (Date.now() < verifyAt) throw Error('Please wait before trying again.');
      if (request.owner && (await current())?.id !== request.owner)
        throw Error('Your session changed. Reopen Moments before continuing.');
      verifyAt = Date.now() + 1500;
      const { data, error } = await client.auth.verifyOtp({
        email, token, type: request.owner ? 'email_change' : 'email',
      });
      if (error) {
        if (++attempts >= 5 || error.status === 429) verifyAt = Date.now() + 60000;
        if (error.status === 429 || attempts >= 5) throw Error('Please wait a minute before trying again.');
        if (error.code === 'otp_expired') throw Error('This code is invalid or expired. Request a fresh code.');
        throw Error('Could not verify that code. Check the digits and try again.');
      }
      const user = data.user;
      if (!user || user.is_anonymous || user.email?.toLowerCase() !== email ||
          !user.email_confirmed_at || (request.owner && user.id !== request.owner)) {
        throw Error('Could not confirm this account. Reopen Moments to check your session.');
      }
      pending = undefined;
      return {
        id: user.id,
        linked: !!request.owner,
        // Signup OTP can also authenticate an existing account. Never import into it.
        fresh: request.signup && !request.owner && user.user_metadata?.moments_registration === request.started,
      };
    },
    async signOut() {
      const result = await client?.auth.signOut({ scope: 'local' });
      if (result?.error) throw result.error;
      pending = undefined;
    },
  };
}
export const emailAuth = emailFlow(createSupabaseClient());
