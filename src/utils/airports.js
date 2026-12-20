// Helpers for the "From -> To" airport route shown across the app.

const tidy = (v) => {
  const s = String(v ?? '').trim();
  // Show 3-letter airport codes (dxb) in capitals (DXB); leave full names as typed.
  return /^[a-z]{3}$/i.test(s) ? s.toUpperCase() : s;
};

export function hasRoute(r) {
  return Boolean((r.from_airport || '').trim() || (r.to_airport || '').trim());
}

/** "DXB → DEL", "DXB → —", "— → DEL", or "—" when both are empty. */
export function formatRoute(r, arrow = '→') {
  const from = tidy(r.from_airport);
  const to = tidy(r.to_airport);
  if (!from && !to) return '—';
  return `${from || '—'} ${arrow} ${to || '—'}`;
}

/** Used for searching. */
export function routeSearchText(r) {
  return `${r.from_airport || ''} ${r.to_airport || ''}`.toLowerCase();
}
