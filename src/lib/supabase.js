import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Fixed internal sign-in identity. You never type it: the login screen asks for the
// numeric password only. Create your Supabase user with exactly this email.
export const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'owner@my-travel-manager.app';

export const isSupabaseConfigured = Boolean(url && anonKey);

// Only the public "anon" key is ever used in the browser. Access to data is
// enforced by Row Level Security in the database, not by this key.
export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true, // stores the session token (never the password)
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export function friendlyError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const message = String(error.message || error);
  if (!navigator.onLine || /failed to fetch|networkerror|load failed|network request failed/i.test(message)) {
    return 'Cannot reach the server. Please check your internet connection and try again.';
  }
  if (/jwt|token.*expired|not authenticated/i.test(message)) {
    return 'Your session has expired. Please log in again.';
  }
  if (/row-level security|permission denied/i.test(message)) {
    return 'You do not have permission to do that. Please log in again.';
  }
  if (/coming_after_going/i.test(message)) {
    return 'Coming Date must be after Going Date.';
  }
  return fallback;
}
