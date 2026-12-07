import { z } from 'zod';

import { MAX_AMOUNT_CENTS, transactionInputSchema } from './spending';

export const MAX_RECEIPT_PAGES = 5;

/** All photos of one receipt together. Vercel rejects requests over 4.5 MB. */
export const MAX_RECEIPT_BYTES = 4_000_000;

/** What kind of product an item is, for grocery insights. */
export const ITEM_SUB_CATEGORIES = [
  'Produce',
  'Dairy & Eggs',
  'Meat & Seafood',
  'Bakery',
  'Pantry',
  'Frozen',
  'Snacks',
  'Drinks',
  'Alcohol',
  'Prepared Food',
  'Household',
  'Personal Care',
  'Baby',
  'Pets',
  'Other',
] as const;
export type ItemSubCategory = (typeof ITEM_SUB_CATEGORIES)[number];

export const receiptItemSchema = z.object({
  rawName: z.string().max(200).nullable(),
  name: z.string().trim().min(1, 'Name every item').max(100),
  subCategory: z.enum(ITEM_SUB_CATEGORIES),
  quantity: z.number().positive().max(100_000),
  /** Before the discount. Negative for returns. */
  totalCents: z.int().min(-MAX_AMOUNT_CENTS).max(MAX_AMOUNT_CENTS),
  discountCents: z.int().min(0).max(MAX_AMOUNT_CENTS),
});
export type ReceiptItemInput = z.infer<typeof receiptItemSchema>;

export const saveReceiptSchema = transactionInputSchema.extend({
  id: z.uuid(),
  items: z.array(receiptItemSchema).max(500),
});
