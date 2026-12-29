import { describe, expect, it } from 'vitest';
import { cashWithManager, formatINR, formatINRCompact, partMonthRent, rupees, settle } from './money';
import { daysStayedInMonth, addMonths, daysInMonth, isValidISODate } from './dates';

describe('formatINR', () => {
  it('uses Indian grouping', () => {
    expect(formatINR(rupees(1234567))).toBe('₹12,34,567');
    expect(formatINR(rupees(7500))).toBe('₹7,500');
    expect(formatINR(rupees(999))).toBe('₹999');
    expect(formatINR(0)).toBe('₹0');
  });
  it('shows paise only when present, and signs', () => {
    expect(formatINR(1250050)).toBe('₹12,500.50');
    expect(formatINR(-rupees(600))).toBe('−₹600');
    expect(formatINR(rupees(600), { sign: true })).toBe('+₹600');
  });
  it('compacts lakhs and thousands', () => {
    expect(formatINRCompact(rupees(185000))).toBe('₹1.9L');
    expect(formatINRCompact(rupees(85000))).toBe('₹85K');
  });
});

describe('partMonthRent (plan example)', () => {
  it('charges ₹5,000 for 20 of 30 days at ₹7,500', () => {
    expect(partMonthRent(rupees(7500), 20, 30)).toBe(rupees(5000));
  });
  it('charges the full month or nothing at the edges', () => {
    expect(partMonthRent(rupees(7500), 30, 30)).toBe(rupees(7500));
    expect(partMonthRent(rupees(7500), 0, 30)).toBe(0);
  });
  it('joining on 11 June stays 20 days', () => {
    expect(daysStayedInMonth('2026-06', '2026-06-11')).toBe(20);
    expect(daysStayedInMonth('2026-06', '2026-05-01', '2026-06-10')).toBe(10);
    expect(daysStayedInMonth('2026-06', '2026-07-01')).toBe(0);
  });
});

describe('settle (plan example)', () => {
  it('refunds ₹11,900', () => {
    const r = settle(rupees(15000), [
      { label: 'Unpaid rent', amount: rupees(2000) },
      { label: 'Electricity share', amount: rupees(600) },
      { label: 'Broken lock', amount: rupees(500) },
    ]);
    expect(r).toEqual({ totalDeductions: rupees(3100), refund: rupees(11900), stillDue: 0 });
  });
  it('keeps the excess as a due', () => {
    expect(settle(rupees(1000), [{ label: 'Rent', amount: rupees(1500) }]).stillDue).toBe(rupees(500));
  });
});

describe('cashWithManager (plan example)', () => {
  it('leaves ₹15,000 with the manager', () => {
    expect(cashWithManager({ collected: rupees(80000), expenses: rupees(5000), handedOver: rupees(60000) })).toBe(rupees(15000));
  });
});

describe('dates', () => {
  it('handles month ends and leap years', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(daysInMonth(2028, 2)).toBe(29);
  });
  it('refuses dates that do not exist', () => {
    expect(isValidISODate('2028-02-29')).toBe(true);
    expect(isValidISODate('2027-02-31')).toBe(false);
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('1-2-2026')).toBe(false);
  });
});
