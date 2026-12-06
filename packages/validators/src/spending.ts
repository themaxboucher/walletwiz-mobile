import { z } from 'zod';

/** $1,000,000.00. Keeps typos out and sums far below the integer limit. */
export const MAX_AMOUNT_CENTS = 100_000_000;

export const amountCentsSchema = z
  .int()
  .positive('Enter an amount')
  .max(MAX_AMOUNT_CENTS, 'That amount is too large');

/** A calendar month, 'YYYY-MM'. */
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use the format YYYY-MM');

export const transactionInputSchema = z.object({
  amountCents: amountCentsSchema,
  categoryId: z.uuid('Pick a category'),
  /** Calendar date, 'YYYY-MM-DD'. */
  date: z.iso.date(),
  storeName: z.string().trim().max(60, 'Keep the store name under 60 characters'),
  note: z.string().trim().max(200, 'Keep the note under 200 characters'),
});
export type TransactionInput = z.infer<typeof transactionInputSchema>;

export const setBudgetSchema = z.object({
  /** Null sets the overall monthly budget. */
  categoryId: z.uuid().nullable(),
  /** The budget applies from this month on. */
  month: monthSchema,
  /** Null removes the budget. */
  amountCents: amountCentsSchema.nullable(),
});
