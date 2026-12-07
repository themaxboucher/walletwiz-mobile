import { z } from 'zod';

import { amountCentsSchema } from './spending';

/** No 0/O or 1/I/L, so a code is easy to read out loud. */
export const INVITE_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const INVITE_CODE_LENGTH = 8;

/** Accepts codes typed in lowercase or with spaces and dashes. */
export function normalizeInviteCode(code: string) {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export const joinHouseholdSchema = z.object({
  code: z
    .string()
    .transform(normalizeInviteCode)
    .pipe(z.string().length(INVITE_CODE_LENGTH, `Codes have ${INVITE_CODE_LENGTH} characters`)),
  /** Sharing starts on this day: the user's own calendar date, 'YYYY-MM-DD'. */
  today: z.iso.date(),
});

export const settleUpSchema = z.object({
  /** False if your partner paid you. */
  paidByYou: z.boolean(),
  amountCents: amountCentsSchema,
  date: z.iso.date(),
});
