import { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Plane } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from '../components/ThemeToggle';

export default function Login() {
  const { signIn, sessionNotice } = useAuth();
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    if (!password) {
      setError('Please enter your numeric password.');
      return;
    }
    if (!navigator.onLine) {
      setError('You appear to be offline. Please check your internet connection.');
      return;
    }
    setError('');
    setSubmitting(true);
    const result = await signIn(password);
    if (!result.ok) {
      setError(result.message);
      setPassword('');
      setSubmitting(false);
    }
    // On success the route guard redirects to the dashboard.
  }

  const message = error || sessionNotice;

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 pb-10 pt-20 sm:py-10">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-card">
            <Plane className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">My Travel Manager</h1>
          <p className="mt-2 text-sm text-ink-soft">Private access. Enter your numeric password to continue.</p>
        </div>

        <form onSubmit={handleSubmit} className="card animate-pop space-y-5 p-6 sm:p-8" noValidate>
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                autoFocus
                value={password}
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={20}
                onChange={(e) => {
                  setPassword(e.target.value.replace(/\D/g, ''));
                  if (error) setError('');
                }}
                className={`field pl-10 pr-12 ${message ? 'field-error' : ''}`}
                placeholder="Enter your numeric password"
                aria-invalid={Boolean(message)}
                aria-describedby={message ? 'login-error' : undefined}
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="icon-btn absolute right-1 top-1/2 -translate-y-1/2"
                aria-label={show ? 'Hide password' : 'Show password'}
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {message && (
            <div
              id="login-error"
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 px-3.5 py-3 text-sm text-red-800 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
              </>
            ) : (
              'Log in'
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
