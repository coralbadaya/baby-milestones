import { createClient } from '@supabase/supabase-js';
import { sharedAuthStorageForThisPage } from './sharedAuthStorage.js';

// Load Supabase URL and Anon Key from environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials missing. Check your environment variables (.env).');
}

// On yarntrails.com the sign-in is kept where book.yarntrails.com (Lullabook)
// can read it too, so one sign-in covers both. Elsewhere: localStorage, as before.
const sharedStorage = sharedAuthStorageForThisPage({ override: import.meta.env.VITE_AUTH_COOKIE_DOMAIN || '' });

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  sharedStorage ? { auth: { storage: sharedStorage } } : undefined,
);

/**
 * True when this browser holds a saved Supabase session (`sb-<project>-auth-token`).
 * Synchronous, so a first paint can tell a likely guest from a returning member
 * before the session has been checked with the server.
 */
export function hasStoredSession() {
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && /^sb-.+-auth-token$/.test(key) && localStorage.getItem(key)) return true;
    }
  } catch {
    /* storage blocked */
  }
  return false;
}
