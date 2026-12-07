// What the user has typed on the keypad, kept as text ("12.5") so a trailing
// "." or "0" stays visible while typing.
import { MAX_AMOUNT_CENTS } from '@walletwiz/validators';

import { formatMoney } from './format';

export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'delete';

export function pressKey(entry: string, key: KeypadKey): string {
  if (key === 'delete') {
    return entry.slice(0, -1);
  }
  if (key === '.') {
    return entry.includes('.') ? entry : `${entry || '0'}.`;
  }
  const next = entry === '0' ? key : entry + key;
  const decimals = next.split('.')[1] ?? '';
  return decimals.length > 2 || entryToCents(next) > MAX_AMOUNT_CENTS ? entry : next;
}

/**
 * The entry left in a text field that shows `formatEntry` and was then edited:
 * "$1,2345" → "12345". Keeps the previous one if the edit isn't an amount.
 */
export function editEntry(text: string, previous: string): string {
  // Some keyboards have a decimal comma instead of a point.
  const entry = text
    .replace(/,$/, '.')
    .replace(/[^\d.-]/g, '')
    .replace(/^-$/, '');
  const isAmount = /^-?\d*(\.\d{0,2})?$/.test(entry);
  return isAmount && Math.abs(entryToCents(entry)) <= MAX_AMOUNT_CENTS ? entry : previous;
}

export function entryToCents(entry: string): number {
  return Math.round((Number(entry) || 0) * 100);
}

export function centsToEntry(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

/** "1234.5" → "$1,234.5" */
export function formatEntry(entry: string, currency: string): string {
  const [dollars = '', decimals] = entry.split('.');
  const whole = formatMoney(Number(dollars) * 100, currency, { trimZeros: true });
  return decimals === undefined ? whole : `${whole}.${decimals}`;
}
