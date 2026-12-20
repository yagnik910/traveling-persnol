// Helpers for the optional Mobile Number field.

export const MOBILE_MAX = 20;

export const mobileDigits = (v) => String(v ?? '').replace(/\D/g, '');

/** Returns an error message, or '' when the number is empty or fine. */
export function validateMobile(v) {
  const t = String(v ?? '').trim();
  if (!t) return '';
  if (!/^\+?[0-9\s\-()]+$/.test(t)) return 'Use only digits, spaces and + - ( ).';
  const n = mobileDigits(t).length;
  if (n < 7 || n > 15) return 'Enter a valid mobile number (7 to 15 digits).';
  return '';
}

/** tap-to-call link */
export function telHref(v) {
  const t = String(v ?? '').trim();
  return `tel:${t.startsWith('+') ? '+' : ''}${mobileDigits(t)}`;
}
