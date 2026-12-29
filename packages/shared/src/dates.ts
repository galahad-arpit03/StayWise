/** Dates are plain YYYY-MM-DD strings in India time, so a date never shifts by a day across time zones. */
export type ISODate = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** True only for a real calendar date in YYYY-MM-DD form, so 2027-02-31 is refused. */
export function isValidISODate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && toISODate(parseISODate(s)) === s;
}

export function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}

export function addDays(s: ISODate, days: number): ISODate {
  const d = parseISODate(s);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function addMonths(s: ISODate, months: number): ISODate {
  const d = parseISODate(s);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  d.setDate(Math.min(day, daysInMonth(d.getFullYear(), d.getMonth() + 1)));
  return toISODate(d);
}

/** Whole days from a to b (b − a). */
export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / 86_400_000);
}

/** "2026-12" for the month a date falls in. */
export const monthKey = (s: ISODate) => s.slice(0, 7);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 16 Dec 2026 */
export function formatDate(s: ISODate, opts: { year?: boolean } = { year: true }): string {
  const [y, m, d] = s.split('-').map(Number);
  return opts.year === false ? `${d} ${MONTHS[m - 1]}` : `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "December 2026" from "2026-12" */
export function formatMonth(key: string, short = false): string {
  const [y, m] = key.split('-').map(Number);
  return `${(short ? MONTHS : MONTHS_LONG)[m - 1]} ${y}`;
}

/**
 * Days a tenant stays in a month, counting the joining and leaving days.
 * `from` and `to` may fall outside the month; `to` may be undefined for an open stay.
 */
export function daysStayedInMonth(key: string, from: ISODate, to?: ISODate): number {
  const [y, m] = key.split('-').map(Number);
  const first = `${key}-01`;
  const last = `${key}-${pad(daysInMonth(y, m))}`;
  const start = from > first ? from : first;
  const end = to && to < last ? to : last;
  if (end < start) return 0;
  return daysBetween(start, end) + 1;
}
