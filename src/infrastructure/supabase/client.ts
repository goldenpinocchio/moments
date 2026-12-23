import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const SUPABASE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

export function hasSupabaseCredentials() {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}

let singleton: SupabaseClient | null = null;
export function createSupabaseClient(): SupabaseClient | null {
  if (!hasSupabaseCredentials()) return null;
  return (singleton ??= createClient(SUPABASE_URL as string, SUPABASE_PUBLISHABLE_KEY as string, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }));
}
