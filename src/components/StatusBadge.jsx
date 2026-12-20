import { STATUS, getTripStatus } from '../utils/dates';

const TONES = {
  [STATUS.UPCOMING]: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 ring-amber-200 dark:ring-amber-500/30',
  [STATUS.ONGOING]: 'bg-blue-50 dark:bg-blue-500/15 text-primary-fg ring-blue-200 dark:ring-blue-500/30',
  [STATUS.COMPLETED]: 'bg-green-50 dark:bg-green-500/15 text-green-700 dark:text-green-300 ring-green-200 dark:ring-green-500/30',
};

export default function StatusBadge({ record }) {
  const status = getTripStatus(record);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${TONES[status]}`}
    >
      {status}
    </span>
  );
}
