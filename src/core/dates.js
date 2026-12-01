/**
 * Date helpers. Every date in the app is a local calendar date string 'YYYY-MM-DD'.
 * Using plain strings (not Date objects) avoids timezone bugs and makes dates easy
 * to compare (`'2026-12-01' < '2026-12-05'` works) and to store as JSON.
 * A stay is described by [checkIn, checkOut): the guest sleeps every night from
 * checkIn up to, but not including, checkOut.
 */

const pad = (n) => String(n).padStart(2, '0');

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s) => new Date(`${s}T00:00:00`);
export const todayISO = () => toISO(new Date());

export function addDays(iso, n) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** Number of nights between two dates (checkOut - checkIn). */
export const nightsBetween = (from, to) => Math.round((parseISO(to) - parseISO(from)) / 86400000);

/** Every night of a stay, as ISO strings. */
export function eachNight(checkIn, checkOut) {
  const out = [];
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) out.push(d);
  return out;
}

const fmt = (iso, opts) => parseISO(iso).toLocaleDateString('en-IN', opts);
export const fmtDay = (iso) => fmt(iso, { day: 'numeric', month: 'short' });                       // 6 Dec
export const fmtDayW = (iso) => fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' });    // Sat, 6 Dec
export const fmtLong = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' });      // Saturday, 6 December
export const fmtWeekday = (iso) => fmt(iso, { weekday: 'short' });                                 // Sat
export const weekdayIndex = (iso) => parseISO(iso).getDay();                                       // 0 = Sunday

/** "6 – 9 Dec" or "28 Dec – 2 Jan" */
export function fmtRange(a, b) {
  const A = parseISO(a), B = parseISO(b);
  if (A.getMonth() === B.getMonth()) return `${A.getDate()} – ${fmtDay(b)}`;
  return `${fmtDay(a)} – ${fmtDay(b)}`;
}

/** Human relative day: "today", "tomorrow", "in 5 days", "3 days ago". */
export function relDay(iso, today) {
  const n = nightsBetween(today, iso);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}
