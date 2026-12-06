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

export function entryToCents(entry: string): number {
  const [dollars = '', decimals = ''] = entry.split('.');
  return Number(dollars) * 100 + Number(decimals.padEnd(2, '0'));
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
