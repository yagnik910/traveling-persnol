import { CalendarClock, CheckCircle2, Plane } from 'lucide-react';
import { STATUS, getTripStatus } from '../utils/dates';

export function computeStats(records) {
  let upcoming = 0;
  let completed = 0;
  let days = 0;
  for (const r of records) {
    const s = getTripStatus(r);
    if (s === STATUS.UPCOMING) upcoming += 1;
    if (s === STATUS.COMPLETED) completed += 1;
    days += Number(r.staying_days) || 0;
  }
  return { total: records.length, upcoming, completed, days };
}

export default function DashboardStats({ records, loading }) {
  const s = computeStats(records);
  const items = [
    { label: 'Total Trips', value: s.total, icon: Plane, tone: 'bg-blue-50 dark:bg-blue-500/15 text-primary-fg' },
    { label: 'Upcoming Trips', value: s.upcoming, icon: CalendarClock, tone: 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300' },
    { label: 'Completed Trips', value: s.completed, icon: CheckCircle2, tone: 'bg-green-50 dark:bg-green-500/15 text-success' },
  ];

  return (
    <section aria-label="Statistics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      {items.map(({ label, value, icon: Icon, tone }, i) => (
        <div
          key={label}
          className={`card flex min-w-0 items-center gap-3 p-4 sm:gap-4 sm:p-5 ${i === 2 ? 'col-span-2 sm:col-span-1' : ''}`}
        >
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${tone}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink-soft sm:text-sm">{label}</p>
            {loading ? (
              <div className="skeleton mt-1 h-6 w-10" />
            ) : (
              <p className="font-display text-2xl font-extrabold leading-tight">{value}</p>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
