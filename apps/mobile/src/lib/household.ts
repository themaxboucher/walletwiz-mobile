import type { RouterOutputs } from '@walletwiz/api';

import { firstName } from './format';

type Household = NonNullable<RouterOutputs['household']['current']>;

/** Who owes whom, e.g. "Sam owes you". */
export function balanceLabel({ partnerName, balanceCents }: Household) {
  const partner = firstName(partnerName);
  if (balanceCents === 0) return `You and ${partner} are even`;
  return balanceCents > 0 ? `${partner} owes you` : `You owe ${partner}`;
}

/** "ABCDEFGH" → "ABCD-EFGH" */
export function formatInviteCode(code: string) {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}
