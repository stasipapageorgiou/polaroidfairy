import { describe, expect, it } from 'vitest';
import { daysInMonth, formatEnteredDate, isValidDate, sortDate, validateDate } from './dates';

const NOW = new Date(2026, 10, 29);

describe('sortDate', () => {
  it('puts a year-only photo at the start of that year', () => {
    expect(sortDate({ year: 2024 })).toBe(Date.UTC(2024, 0, 1));
  });
  it('puts a month-only photo at the start of that month', () => {
    expect(sortDate({ year: 2024, month: 7 })).toBe(Date.UTC(2024, 6, 1));
  });
  it('uses the full date when it has one', () => {
    expect(sortDate({ year: 2024, month: 7, day: 14 })).toBe(Date.UTC(2024, 6, 14));
  });
  it('orders year-only before any dated photo in the same year', () => {
    expect(sortDate({ year: 2024 })).toBeLessThan(sortDate({ year: 2024, month: 1, day: 2 }));
  });
});

describe('formatEnteredDate', () => {
  it('shows only what was entered', () => {
    expect(formatEnteredDate({ year: 2024 })).toBe('2024');
    expect(formatEnteredDate({ year: 2024, month: 7 })).toBe('July 2024');
    expect(formatEnteredDate({ year: 2024, month: 7, day: 14 })).toBe('July 14, 2024');
  });
});

describe('validateDate', () => {
  it('needs a year', () => {
    expect(validateDate({}, NOW).year).toBe('Add a year to save');
  });
  it('rejects years before 1972 and after the current year', () => {
    expect(validateDate({ year: 1971 }, NOW).year).toBeDefined();
    expect(validateDate({ year: 2027 }, NOW).year).toBeDefined();
    expect(isValidDate({ year: 1972 }, NOW)).toBe(true);
    expect(isValidDate({ year: 2026 }, NOW)).toBe(true);
  });
  it("doesn't allow a day without a month", () => {
    expect(validateDate({ year: 2024, day: 3 }, NOW).day).toBe('Pick a month before the day');
  });
  it('checks the day against the real calendar', () => {
    expect(validateDate({ year: 2025, month: 2, day: 30 }, NOW).day).toBe('February 2025 has 28 days');
    expect(validateDate({ year: 2025, month: 2, day: 29 }, NOW).day).toBeDefined();
    expect(isValidDate({ year: 2024, month: 2, day: 29 }, NOW)).toBe(true);
    expect(validateDate({ year: 2024, month: 4, day: 31 }, NOW).day).toBe('April has 30 days');
    expect(isValidDate({ year: 2024, month: 7, day: 14 }, NOW)).toBe(true);
  });
  it('rejects months outside 1–12', () => {
    expect(validateDate({ year: 2024, month: 13 }, NOW).month).toBeDefined();
    expect(validateDate({ year: 2024, month: 0 }, NOW).month).toBeDefined();
  });
});

describe('daysInMonth', () => {
  it('knows leap years', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2023, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(1900, 2)).toBe(28);
  });
});
