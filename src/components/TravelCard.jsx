import { FileDown, Pencil, Trash2 } from 'lucide-react';
import { formatDate } from '../utils/dates';
import StatusBadge from './StatusBadge';
import { formatRoute } from '../utils/airports';
import { telHref } from '../utils/phone';

function Field({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium">{children}</dd>
    </div>
  );
}

export function TravelCards({ records, onEdit, onDelete, onExport }) {
  return (
    <ul className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 xl:hidden">
      {records.map((r) => (
        <li key={r.id} className="min-w-0 rounded-xl border border-line bg-card p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 flex-1 break-words font-display text-base font-bold">{r.name}</p>
            <StatusBadge record={r} />
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            <Field label="Mobile Number">
              {r.mobile_number ? (
                <a href={telHref(r.mobile_number)} className="inline-flex min-h-[32px] items-center text-primary-fg underline-offset-2 hover:underline">
                  {r.mobile_number}
                </a>
              ) : (
                '—'
              )}
            </Field>
            <Field label="Going Date">{formatDate(r.going_date)}</Field>
            <Field label="Coming Date">{formatDate(r.coming_date)}</Field>
            <Field label="Staying Days">{r.staying_days}</Field>
            <Field label="Flight Name">{r.flight_name}</Field>
            <Field label="From → To">{formatRoute(r)}</Field>
          </dl>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3">
            <button className="btn-secondary !px-2" onClick={() => onExport(r)} aria-label={`Export ${r.name} as PDF`}>
              <FileDown className="h-4 w-4" /> PDF
            </button>
            <button className="btn-secondary !px-2" onClick={() => onEdit(r)} aria-label={`Edit ${r.name}`}>
              <Pencil className="h-4 w-4" /> Edit
            </button>
            <button
              className="btn-secondary !px-2 !text-danger hover:!bg-red-50 dark:hover:!bg-red-500/15"
              onClick={() => onDelete(r)}
              aria-label={`Delete ${r.name}`}
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default TravelCards;
