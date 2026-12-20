import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ADMIN_EMAIL, friendlyError, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState('');

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session ?? null);
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next ?? null);
      if (event === 'SIGNED_OUT') setLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (password) => {
    setSessionNotice('');
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: ADMIN_EMAIL,
        password,
      });
      if (error) {
        if (/invalid login credentials/i.test(error.message)) {
          return { ok: false, message: 'Incorrect password. Please try again.' };
        }
        if (/rate limit|too many/i.test(error.message)) {
          return { ok: false, message: 'Too many attempts. Please wait a minute and try again.' };
        }
        return { ok: false, message: friendlyError(error, 'Could not log in. Please try again.') };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, message: friendlyError(err, 'Could not log in. Please try again.') };
    }
  }, []);

  // Changing the password re-checks the current one first, so a borrowed, still-logged-in
  // device cannot lock the owner out. Other devices are then signed out.
  const changePassword = useCallback(
    async (current, next) => {
      const email = session?.user?.email || ADMIN_EMAIL;
      try {
        const { error: verifyError } = await supabase.auth.signInWithPassword({ email, password: current });
        if (verifyError) {
          if (/invalid login credentials/i.test(verifyError.message)) {
            return { ok: false, field: 'current', message: 'Your current password is incorrect.' };
          }
          if (/rate limit|too many/i.test(verifyError.message)) {
            return { ok: false, message: 'Too many attempts. Please wait a minute and try again.' };
          }
          return { ok: false, message: friendlyError(verifyError, 'Could not check your current password.') };
        }

        const { error } = await supabase.auth.updateUser({ password: next });
        if (error) {
          const msg = String(error.message || '');
          if (/different from the old|same as the old|same password/i.test(msg)) {
            return { ok: false, field: 'next', message: 'The new password must be different from the current one.' };
          }
          if (/weak|at least|characters|too short|pwned|easy to guess/i.test(msg)) {
            return { ok: false, field: 'next', message: 'This password was not accepted as it is too short or too easy to guess. Try a longer one (8 or more digits).' };
          }
          if (/rate limit|too many/i.test(msg)) {
            return { ok: false, message: 'Too many attempts. Please wait a minute and try again.' };
          }
          return { ok: false, message: friendlyError(error, 'Could not change the password. Nothing was changed.') };
        }

        // Best effort: log out every other device that still holds the old password's session.
        try {
          await supabase.auth.signOut({ scope: 'others' });
        } catch {
          /* the password is already changed; ignore */
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, message: friendlyError(err, 'Could not change the password. Nothing was changed.') };
      }
    },
    [session]
  );

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } finally {
      setSession(null);
    }
  }, []);

  // Used when the database reports an expired/invalid session.
  const expireSession = useCallback(async () => {
    setSessionNotice('Your session has expired. Please log in again.');
    try {
      await supabase.auth.signOut();
    } finally {
      setSession(null);
    }
  }, []);

  const value = useMemo(
    () => ({ session, user: session?.user ?? null, loading, signIn, signOut, changePassword, expireSession, sessionNotice }),
    [session, loading, signIn, signOut, changePassword, expireSession, sessionNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
