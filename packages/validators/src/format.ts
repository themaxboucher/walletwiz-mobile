// Text the app and the server's notifications write the same way.

/**
 * Formats integer cents as currency, e.g. 123456 → "$1,234.56".
 * `trimZeros` drops the cents from whole amounts: 200000 → "$2,000".
 */
export function formatMoney(cents: number, currency: string, { trimZeros = false } = {}): string {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency,
    minimumFractionDigits: trimZeros && cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}
