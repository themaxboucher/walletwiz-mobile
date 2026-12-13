import { and, gte, lt } from '@walletwiz/db';
import { transaction } from '@walletwiz/db/schema';

/** Matches expenses dated in the month 'YYYY-MM'. */
export function isInMonth(month: string) {
  return and(
    gte(transaction.date, firstDay(month)),
    lt(transaction.date, firstDayOfNextMonth(month)),
  );
}

/**
 * Whether it's the month 'YYYY-MM' somewhere in the world right now. The server doesn't
 * know the user's timezone, so for a few hours both the old and the new month count.
 */
export function isCurrentMonth(month: string, now = Date.now()) {
  const hour = 60 * 60 * 1000;
  return [now - 12 * hour, now + 14 * hour].some((time) =>
    new Date(time).toISOString().startsWith(month),
  );
}

/** 'YYYY-MM' → its first day, 'YYYY-MM-01'. */
export function firstDay(month: string): string {
  return `${month}-01`;
}

/** First day of the month after 'YYYY-MM'. */
function firstDayOfNextMonth(month: string): string {
  const [year = 0, monthNumber = 0] = month.split('-').map(Number);
  return monthNumber === 12
    ? `${year + 1}-01-01`
    : `${year}-${String(monthNumber + 1).padStart(2, '0')}-01`;
}
