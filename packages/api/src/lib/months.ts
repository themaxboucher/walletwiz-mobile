/** 'YYYY-MM' → its first day, 'YYYY-MM-01'. */
export function firstDay(month: string): string {
  return `${month}-01`;
}

/** First day of the month after 'YYYY-MM'. */
export function firstDayOfNextMonth(month: string): string {
  const [year = 0, monthNumber = 0] = month.split('-').map(Number);
  return monthNumber === 12
    ? `${year + 1}-01-01`
    : `${year}-${String(monthNumber + 1).padStart(2, '0')}-01`;
}
