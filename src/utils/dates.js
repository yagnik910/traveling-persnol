// All dates are handled as plain "YYYY-MM-DD" strings and parsed as LOCAL dates,
// which avoids the classic off-by-one-day timezone bug of `new Date('2026-01-01')`.

export function parseISODate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDaysISO(iso, days) {
  const date = parseISODate(iso);
  if (!date || !Number.isFinite(days)) return '';
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function diffDaysISO(fromIso, toIso) {
  const a = parseISODate(fromIso);
  const b = parseISODate(toIso);
  if (!a || !b) return null;
  return Math.round((b - a) / 86400000);
}

export function formatDate(iso) {
  const date = parseISODate(iso);
  if (!date) return '—';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatLongToday() {
  return new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export const STATUS = {
  UPCOMING: 'Upcoming',
  ONGOING: 'Ongoing',
  COMPLETED: 'Completed',
};

export function getTripStatus(record, today = todayISO()) {
  if (today < record.going_date) return STATUS.UPCOMING;
  if (today > record.coming_date) return STATUS.COMPLETED;
  return STATUS.ONGOING;
}

// Whole days elapsed since the Coming Date. 0 = returned today.
// Returns null while the trip has not ended yet (still upcoming or ongoing).
export function daysSinceReturn(record, today = todayISO()) {
  const diff = diffDaysISO(record.coming_date, today);
  return diff === null || diff < 0 ? null : diff;
}

export function daysUntilReturn(record, today = todayISO()) {
  const diff = diffDaysISO(today, record.coming_date);
  return diff === null || diff < 0 ? null : diff;
}

// Plain-text label used in the table, cards and PDF.
export function returnCounterText(record, today = todayISO()) {
  const since = daysSinceReturn(record, today);
  if (since === null) {
    const left = daysUntilReturn(record, today);
    if (left === null) return '—';
    return left === 0 ? 'Returns today' : `Returns in ${left} day${left === 1 ? '' : 's'}`;
  }
  if (since === 0) return 'Returned today';
  return `${since} day${since === 1 ? '' : 's'}`;
}
