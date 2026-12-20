import { useMemo } from 'react';
import { CalendarCheck, PlaneTakeoff } from 'lucide-react';
import { useToday } from '../hooks/useToday';
import { daysSinceReturn, daysUntilReturn, formatDate } from '../utils/dates';

// 20 days or fewer since return = red, more than 20 days = green.
const RECENT_DAYS = 20;

const TONES = {
  red: { box: 'bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400', num: 'text-red-600 dark:text-red-400' },
  green: { box: 'bg-green-50 dark:bg-green-500/15 text-green-600 dark:text-green-400', num: 'text-green-600 dark:text-green-400' },
  amber: { box: 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300', num: 'text-amber-600 dark:text-amber-300' },
};

function Row({ record, today }) {
  const since = daysSinceReturn(record, today);
  const returned = since !== null;
  const left = returned ? null : daysUntilReturn(record, today);
  const tone = TONES[!returned ? 'amber' : since <= RECENT_DAYS ? 'red' : 'green'];
  const count = returned ? since : left;
  const Icon = returned ? CalendarCheck : PlaneTakeoff;

  return (
    <li className="card flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:p-5">
      <div className="flex items-center gap-3 sm:gap-4">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${tone.box}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-medium text-ink-soft sm:text-sm">
            {returned ? 'Days Since Return' : 'Days Until Return'}
          </p>
          <p className="flex items-baseline gap-2">
            <span className={`font-display text-3xl font-extrabold leading-tight ${tone.num}`}>{count}</span>
            <span className="text-sm text-ink-soft">{count === 1 ? 'day' : 'days'}</span>
          </p>
        </div>
      </div>

      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate font-display text-lg font-bold" title={record.name}>
          {record.name}
        </p>
        <p className="truncate text-sm text-ink-soft" title={record.flight_name}>
          {returned ? 'Returned' : 'Returns'} {formatDate(record.coming_date)} · {record.flight_name}
        </p>
      </div>
    </li>
  );
}

export default function ReturnTracker({ records }) {
  const today = useToday();

  const sorted = useMemo(() => {
    const returned = [];
    const notYet = [];
    for (const r of records) {
      (daysSinceReturn(r, today) !== null ? returned : notYet).push(r);
    }
    // Most recently returned first, then people still away (soonest return first).
    returned.sort((a, b) => b.coming_date.localeCompare(a.coming_date));
    notYet.sort((a, b) => a.coming_date.localeCompare(b.coming_date));
    return [...returned, ...notYet];
  }, [records, today]);

  if (records.length === 0) return null;

  return (
    <section aria-labelledby="return-heading" className="space-y-4">
      <div>
        <h2 id="return-heading" className="font-display text-xl font-bold">
          Days Since Return
        </h2>
        <p className="text-sm text-ink-soft">
          <span className="font-semibold text-red-600 dark:text-red-400">Red</span> = 20 days or less since return,{' '}
          <span className="font-semibold text-green-600 dark:text-green-400">Green</span> = more than 20 days.
        </p>
      </div>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {sorted.map((r) => (
          <Row key={r.id} record={r} today={today} />
        ))}
      </ul>
    </section>
  );
}
