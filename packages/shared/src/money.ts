/**
 * Money rules from docs/PLAN.md section 9.
 * Every amount is a whole number of paise (₹1 = 100 paise), never a decimal.
 */
export type Paise = number;

export const rupees = (r: number): Paise => Math.round(r * 100);
export const toRupees = (p: Paise): number => p / 100;

/** Indian digit grouping: 12,34,567. Written by hand because Intl is not reliable on every Android phone. */
function groupIndian(whole: string): string {
  if (whole.length <= 3) return whole;
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

/** ₹12,500 or ₹12,500.50. Paise are shown only when they are not zero. */
export function formatINR(p: Paise, opts: { sign?: boolean } = {}): string {
  const negative = p < 0;
  const abs = Math.abs(Math.round(p));
  const whole = groupIndian(String(Math.floor(abs / 100)));
  const fraction = abs % 100;
  const body = fraction ? `${whole}.${String(fraction).padStart(2, '0')}` : whole;
  const sign = negative ? '−' : opts.sign && p > 0 ? '+' : '';
  return `${sign}₹${body}`;
}

/** ₹1.2L, ₹85K: for small stat tiles. */
export function formatINRCompact(p: Paise): string {
  const r = Math.abs(p) / 100;
  const sign = p < 0 ? '−' : '';
  if (r >= 1_00_00_000) return `${sign}₹${trim(r / 1_00_00_000)}Cr`;
  if (r >= 1_00_000) return `${sign}₹${trim(r / 1_00_000)}L`;
  if (r >= 1_000) return `${sign}₹${trim(r / 1_000)}K`;
  return formatINR(p);
}
const trim = (n: number) => (Math.round(n * 10) / 10).toString();

/**
 * part rent = monthly rent × days stayed ÷ days in that month (section 9.2).
 * Rounded to the nearest rupee.
 */
export function partMonthRent(monthly: Paise, daysStayed: number, daysInMonth: number): Paise {
  if (daysStayed >= daysInMonth) return monthly;
  if (daysStayed <= 0) return 0;
  return Math.round((monthly * daysStayed) / daysInMonth / 100) * 100;
}

export interface SettlementLine {
  label: string;
  amount: Paise;
}

/**
 * Move-out settlement (section 10.2). A positive refund goes to the tenant.
 * If deductions are more than the deposit, the rest stays as a due.
 */
export function settle(deposit: Paise, deductions: SettlementLine[]) {
  const totalDeductions = deductions.reduce((sum, d) => sum + d.amount, 0);
  const balance = deposit - totalDeductions;
  return {
    totalDeductions,
    refund: Math.max(balance, 0),
    stillDue: Math.max(-balance, 0),
  };
}

/**
 * cash with manager = cash collected − cash refunds − expenses paid from cash − confirmed handovers (section 9.4).
 */
export function cashWithManager(x: {
  collected: Paise;
  refunds?: Paise;
  expenses?: Paise;
  handedOver: Paise;
}): Paise {
  return x.collected - (x.refunds ?? 0) - (x.expenses ?? 0) - x.handedOver;
}
