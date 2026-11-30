/** Date helpers for Polaroids: sort dates, display, and validation. Plain TypeScript. */
import { FIRST_YEAR } from './model';

export interface PartialDate {
  year?: number;
  month?: number;
  day?: number;
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * year, month (or 1), day (or 1) as UTC milliseconds.
 * A photo with only a year sorts to the start of that year.
 */
export function sortDate(d: { year: number; month?: number; day?: number }): number {
  return Date.UTC(d.year, (d.month ?? 1) - 1, d.day ?? 1);
}

/** Only the parts that were entered: "2024", "July 2024", or "July 14, 2024". Never invents a day. */
export function formatEnteredDate(d: { year: number; month?: number; day?: number }): string {
  if (d.month == null) return String(d.year);
  const month = MONTH_NAMES[d.month - 1];
  if (d.day == null) return `${month} ${d.year}`;
  return `${month} ${d.day}, ${d.year}`;
}

export interface DateErrors {
  year?: string;
  month?: string;
  day?: string;
}

/** Validates a date as the details form will. An empty result means it can be saved. */
export function validateDate(d: PartialDate, now: Date = new Date()): DateErrors {
  const errors: DateErrors = {};
  const currentYear = now.getFullYear();

  if (d.year == null || Number.isNaN(d.year)) {
    errors.year = 'Add a year to save';
  } else if (!Number.isInteger(d.year) || d.year < FIRST_YEAR || d.year > currentYear) {
    errors.year = `Use a year from ${FIRST_YEAR} to ${currentYear}`;
  }

  if (d.month != null && (!Number.isInteger(d.month) || d.month < 1 || d.month > 12)) {
    errors.month = 'Pick a month from the list';
  }

  if (d.day != null) {
    if (d.month == null) {
      errors.day = 'Pick a month before the day';
    } else if (!errors.month) {
      const max = d.year != null && !errors.year ? daysInMonth(d.year, d.month) : daysInMonth(2000, d.month);
      if (!Number.isInteger(d.day) || d.day < 1 || d.day > max) {
        const monthName = MONTH_NAMES[d.month - 1];
        errors.day =
          d.month === 2 && d.year != null && !errors.year
            ? `February ${d.year} has ${max} days`
            : `${monthName} has ${max} days`;
      }
    }
  }

  return errors;
}

export function isValidDate(d: PartialDate, now?: Date): boolean {
  return Object.keys(validateDate(d, now)).length === 0;
}
