// Calendar dates are 'YYYY-MM-DD' and months 'YYYY-MM', always in the phone's
// timezone. Never use toISOString() for these: it converts to UTC.

const LOCALE = 'en-US';

export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * 'YYYY-MM-DD' or 'YYYY-MM' → noon that day (or on the 1st). Noon, because the
 * JS engine and the system formatter can disagree by an hour around clock
 * changes, which turns midnight on Nov 1 into "October".
 */
export function parseDate(value: string): Date {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function today(): string {
  return toDateString(new Date());
}

export function currentMonth(): string {
  return today().slice(0, 7);
}

export function addMonths(month: string, count: number): string {
  const date = parseDate(month);
  date.setMonth(date.getMonth() + count);
  return toDateString(date).slice(0, 7);
}

export function daysInMonth(month: string): number {
  const date = parseDate(month);
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

/** "December" */
export function monthName(month: string): string {
  return parseDate(month).toLocaleDateString(LOCALE, { month: 'long' });
}

/** "December 2026" */
export function monthAndYear(month: string): string {
  return parseDate(month).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
}

/** "Dec 3" */
export function shortDate(date: string): string {
  return parseDate(date).toLocaleDateString(LOCALE, { month: 'short', day: 'numeric' });
}

/** "Dec 3, 2026" */
export function fullDate(date: string): string {
  return parseDate(date).toLocaleDateString(LOCALE, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/** "Today", "Yesterday" or "Thu, Dec 3" */
export function relativeDay(date: string): string {
  if (date === today()) return 'Today';
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date === toDateString(yesterday)) return 'Yesterday';
  return parseDate(date).toLocaleDateString(LOCALE, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
