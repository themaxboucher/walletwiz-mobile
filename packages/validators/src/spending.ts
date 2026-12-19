import { z } from 'zod';

/** $1,000,000.00. Keeps typos out and sums far below the integer limit. */
export const MAX_AMOUNT_CENTS = 100_000_000;

export const amountCentsSchema = z
  .int()
  .positive('Enter an amount')
  .max(MAX_AMOUNT_CENTS, 'That amount is too large');

/** A calendar month, 'YYYY-MM'. */
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use the format YYYY-MM');

/** How a shared expense is divided. */
export const splitSchema = z.object({
  /** False if your partner paid. */
  paidByYou: z.boolean(),
  /** Your partner's share is the rest. Null splits it evenly. */
  yourShareCents: z.int().min(0).max(MAX_AMOUNT_CENTS).nullable(),
});
export type Split = z.infer<typeof splitSchema>;

/** Your half of an expense. Whoever paid covers the odd cent. */
export function evenShareCents(totalCents: number, paidByYou: boolean) {
  return paidByYou ? Math.ceil(totalCents / 2) : Math.floor(totalCents / 2);
}

const merchantName = z.string().trim().max(60, 'Keep the name under 60 characters');

/** A website such as 'costco.com', without 'https://' or a path. */
export const domainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(253)
  .regex(/^[^\s/?#@:]+\.[^\s/?#@:.]+$/, 'Use a website such as costco.com');

export const merchantInputSchema = z.object({
  name: merchantName.min(1, 'Enter a name'),
  /** Null removes the logo. */
  domain: domainSchema.nullable(),
});
export type MerchantInput = z.infer<typeof merchantInputSchema>;

export const transactionInputSchema = z.object({
  amountCents: amountCentsSchema,
  categoryId: z.uuid('Pick a category'),
  /** Calendar date, 'YYYY-MM-DD'. */
  date: z.iso.date(),
  /** Empty for none. Optional only because older app builds send storeName instead. */
  merchantName: merchantName.optional(),
  /** Without one, a merchant you've used before keeps the one it has. */
  merchantDomain: domainSchema.nullish(),
  /** App builds from before stores became merchants. Remove once the phones have a newer build. */
  storeName: merchantName.optional(),
  note: z.string().trim().max(200, 'Keep the note under 200 characters'),
  /** Null makes the expense private. */
  split: splitSchema.nullable(),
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
