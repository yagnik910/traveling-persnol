import { FileDown, Pencil, Trash2 } from 'lucide-react';
import { formatDate } from '../utils/dates';
import StatusBadge from './StatusBadge';
import { formatRoute, hasRoute } from '../utils/airports';
import { telHref } from '../utils/phone';

export default function TravelTable({ records, onEdit, onDelete, onExport }) {
  return (
    <div className="hidden overflow-x-auto xl:block">
      <table className="w-full min-w-[1040px] text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-muted text-xs uppercase tracking-wide text-ink-soft">
            <th className="px-4 py-3 font-semibold">Name</th>
            <th className="px-4 py-3 font-semibold">Mobile Number</th>
            <th className="px-4 py-3 font-semibold">Going Date</th>
            <th className="px-4 py-3 font-semibold">Staying Days</th>
            <th className="px-4 py-3 font-semibold">Coming Date</th>
            <th className="px-4 py-3 font-semibold">Flight Name</th>
            <th className="px-4 py-3 font-semibold">From → To</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {records.map((r) => (
            <tr key={r.id} className="transition-colors hover:bg-muted">
              <td className="max-w-[180px] truncate px-4 py-3.5 font-semibold" title={r.name}>
                {r.name}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">
                {r.mobile_number ? (
                  <a href={telHref(r.mobile_number)} className="font-medium hover:text-primary-fg hover:underline">
                    {r.mobile_number}
                  </a>
                ) : (
                  <span className="text-ink-soft">—</span>
                )}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">{formatDate(r.going_date)}</td>
              <td className="px-4 py-3.5">{r.staying_days}</td>
              <td className="whitespace-nowrap px-4 py-3.5">{formatDate(r.coming_date)}</td>
              <td className="max-w-[160px] truncate px-4 py-3.5" title={r.flight_name}>
                {r.flight_name}
              </td>
              <td className="max-w-[220px] truncate px-4 py-3.5" title={hasRoute(r) ? formatRoute(r) : undefined}>
                {hasRoute(r) ? <span className="font-medium">{formatRoute(r)}</span> : <span className="text-ink-soft">—</span>}
              </td>
              <td className="px-4 py-3.5">
                <StatusBadge record={r} />
              </td>
              <td className="px-4 py-2">
                <div className="flex justify-end gap-1">
                  <button className="icon-btn" onClick={() => onExport(r)} aria-label={`Export ${r.name} as PDF`} title="Export PDF">
                    <FileDown className="h-4 w-4" />
                  </button>
                  <button className="icon-btn" onClick={() => onEdit(r)} aria-label={`Edit ${r.name}`} title="Edit">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    className="icon-btn hover:!bg-red-50 dark:hover:!bg-red-500/15 hover:!text-danger"
                    onClick={() => onDelete(r)}
                    aria-label={`Delete ${r.name}`}
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
