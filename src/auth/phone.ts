import { createSupabaseClient } from '../infrastructure/supabase/client';
import { loadRemoteState } from '../data/repositories/supabaseMomentsRepository';
import { createInitialState } from '../domain/moments';
import type { SupabaseClient } from '@supabase/supabase-js';

export function phoneFlow(client: SupabaseClient | null) {
  let expected: string | undefined;
  return {
    async member() {
      const user = (await client?.auth.getSession())?.data.session?.user;
      return !!user && !user.is_anonymous;
    },
    async send(phone: string, signup: boolean) {
      if (!client) throw Error('SMS is disabled in this preview.');
      const user = (await client.auth.getSession()).data.session?.user;
      if (user && !user.is_anonymous) throw Error('Sign out before switching accounts.');
      expected = user?.id;
      if (signup && !user) throw Error('Connect your guest session first and try again.');
      const { error } = signup
        ? await client.auth.updateUser({ phone })
        : await client.auth.signInWithOtp({ phone, options: { shouldCreateUser: false } });
      if (error) throw Error('Could not send the code. Check the number, account and SMS settings.');
    },
    async verify(phone: string, token: string, signup: boolean) {
      if (!client) throw Error('SMS is disabled in this preview.');
      const { data, error } = await client.auth.verifyOtp({
        phone,
        token,
        type: signup ? 'phone_change' : 'sms',
      });
      if (error || !data.user || data.user.is_anonymous || (signup && data.user.id !== expected))
        throw Error('Verification failed. Check the code or request another.');
      if (signup) return createInitialState();
      try {
        const saved = await loadRemoteState(client);
        return saved ?? createInitialState();
      } catch {
        await client.auth.signOut({ scope: 'local' });
        throw Error('Your account could not be loaded. Please reconnect and sign in again.');
      }
    },
    async signOut() {
      const response = await client?.auth.signOut({ scope: 'local' });
      if (response?.error) throw response.error;
    },
  };
}
export const phoneAuth = phoneFlow(createSupabaseClient());
