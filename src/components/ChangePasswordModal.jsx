import { useState } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import Modal from './Modal';
import { useAuth } from '../hooks/useAuth';

const MIN = 6;
const MAX = 20; // same limit as the login screen

function PasswordField({ id, label, value, onChange, autoComplete, show, error, hint, autoFocus }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        type={show ? 'text' : 'password'}
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        maxLength={MAX}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        className={`field ${error ? 'field-error' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-msg`}
      />
      <p id={`${id}-msg`} role={error ? 'alert' : undefined} className={`mt-1.5 text-sm ${error ? 'text-danger' : 'text-ink-soft'}`}>
        {error || hint}
      </p>
    </div>
  );
}

export default function ChangePasswordModal({ onClose, onDone }) {
  const { changePassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const e = {};
    if (!current) e.current = 'Enter your current password.';
    if (!next) e.next = 'Enter a new password.';
    else if (next.length < MIN) e.next = `Use at least ${MIN} digits.`;
    else if (next === current) e.next = 'The new password must be different from the current one.';
    if (!confirm) e.confirm = 'Type the new password again.';
    else if (next && confirm !== next) e.confirm = 'The two passwords do not match.';
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (submitting) return;
    setServerError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    if (!navigator.onLine) {
      setServerError('You appear to be offline. Please check your internet connection.');
      return;
    }
    setSubmitting(true);
    const result = await changePassword(current, next);
    if (result.ok) {
      onDone();
      return;
    }
    if (result.field) setErrors({ [result.field]: result.message });
    else setServerError(result.message);
    if (result.field === 'current') setCurrent('');
    setSubmitting(false);
  }

  return (
    <Modal title="Change Password" size="sm" onClose={onClose} locked={submitting}>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-fg">
            <KeyRound className="h-5 w-5" />
          </div>
          <p className="text-sm text-ink-soft">
            Your password is numbers only. After you change it, other devices will be logged out and must use the new password.
          </p>
        </div>

        <PasswordField
          id="cp-current"
          label="Current password"
          value={current}
          onChange={(v) => {
            setCurrent(v);
            setErrors((e) => ({ ...e, current: undefined }));
          }}
          autoComplete="current-password"
          show={show}
          error={errors.current}
          autoFocus
        />
        <PasswordField
          id="cp-new"
          label="New password"
          value={next}
          onChange={(v) => {
            setNext(v);
            setErrors((e) => ({ ...e, next: undefined }));
          }}
          autoComplete="new-password"
          show={show}
          error={errors.next}
          hint="Numbers only. 8 or more digits is safer."
        />
        <PasswordField
          id="cp-confirm"
          label="Confirm new password"
          value={confirm}
          onChange={(v) => {
            setConfirm(v);
            setErrors((e) => ({ ...e, confirm: undefined }));
          }}
          autoComplete="new-password"
          show={show}
          error={errors.confirm}
        />

        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={show}
            onChange={(e) => setShow(e.target.checked)}
            className="h-5 w-5 rounded border-line accent-primary"
          />
          {show ? <EyeOff className="h-4 w-4 text-ink-soft" /> : <Eye className="h-4 w-4 text-ink-soft" />}
          Show passwords
        </label>

        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 px-3.5 py-3 text-sm text-red-800 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="min-w-0 break-words">{serverError}</p>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Changing…
              </>
            ) : (
              'Change password'
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
