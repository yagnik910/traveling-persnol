import { useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { formatDate } from '../utils/dates';
import { formatRoute, hasRoute } from '../utils/airports';

export default function DeleteConfirmation({ record, onCancel, onConfirm }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function handleConfirm() {
    if (deleting) return;
    setDeleting(true);
    setError('');
    const result = await onConfirm(record);
    if (!result.ok) {
      setError(result.message);
      setDeleting(false);
    }
  }

  return (
    <Modal title="Delete travel record?" onClose={onCancel} locked={deleting} size="sm">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 dark:bg-red-500/15 text-danger">
          <Trash2 className="h-5 w-5" />
        </div>
        <p className="text-sm text-ink-soft">This will permanently delete the following record. This cannot be undone.</p>
      </div>

      <dl className="mt-4 space-y-1.5 rounded-xl border border-line bg-muted p-4 text-sm">
        <div className="flex justify-between gap-4"><dt className="text-ink-soft">Name</dt><dd className="break-words text-right font-semibold">{record.name}</dd></div>
        {record.mobile_number && (
          <div className="flex justify-between gap-4"><dt className="text-ink-soft">Mobile</dt><dd className="font-medium">{record.mobile_number}</dd></div>
        )}
        <div className="flex justify-between gap-4"><dt className="text-ink-soft">Going</dt><dd className="font-medium">{formatDate(record.going_date)}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-ink-soft">Coming</dt><dd className="font-medium">{formatDate(record.coming_date)}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-ink-soft">Flight</dt><dd className="break-words text-right font-medium">{record.flight_name}</dd></div>
        {hasRoute(record) && (
          <div className="flex justify-between gap-4"><dt className="text-ink-soft">Route</dt><dd className="break-words text-right font-medium">{formatRoute(record)}</dd></div>
        )}
      </dl>

      {error && (
        <div role="alert" className="mt-4 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button onClick={onCancel} disabled={deleting} className="btn-secondary">Cancel</button>
        <button onClick={handleConfirm} disabled={deleting} className="btn-danger">
          {deleting ? (<><Loader2 className="h-4 w-4 animate-spin" /> Deleting…</>) : 'Delete'}
        </button>
      </div>
    </Modal>
  );
}
