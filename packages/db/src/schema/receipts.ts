import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

import { user } from './auth';
import { createdAt, updatedAt } from './columns';
import { category, transaction } from './spending';

/**
 * A scanned receipt. The amounts here are what the model read; once saved, the
 * linked transaction holds what the user confirmed.
 */
export const receipt = pgTable(
  'receipt',
  {
    // Chosen by the phone, so retrying an upload can't create a second receipt.
    id: uuid('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    status: text('status', {
      enum: ['processing', 'needs_review', 'failed', 'saved'],
    }).notNull(),
    // Set when the receipt is saved as an expense.
    transactionId: uuid('transaction_id')
      .unique()
      .references(() => transaction.id, { onDelete: 'cascade' }),
    // Where each photo is stored, in page order.
    pageKeys: text('page_keys').array().notNull(),
    processingStartedAt: timestamp('processing_started_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    // Why reading failed, written for the user.
    failureMessage: text('failure_message'),
    // Kept so models can be compared and misreads looked into.
    model: text('model'),
    rawOutput: text('raw_output'),
    merchantName: text('merchant_name'),
    merchantDomain: text('merchant_domain'),
    date: date('date'),
    suggestedCategoryId: uuid('suggested_category_id').references(() => category.id, {
      onDelete: 'set null',
    }),
    // Off the whole receipt, not a single item.
    discountCents: integer('discount_cents').notNull().default(0),
    taxCents: integer('tax_cents').notNull().default(0),
    // Deposits, bag fees, tips.
    feesCents: integer('fees_cents').notNull().default(0),
    totalCents: integer('total_cents'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('receipt_user_status_idx').on(table.userId, table.status),
    check(
      'receipt_saved_has_transaction',
      sql`(${table.status} = 'saved') = (${table.transactionId} is not null)`,
    ),
  ],
);

export const receiptItem = pgTable(
  'receipt_item',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    receiptId: uuid('receipt_id')
      .notNull()
      .references(() => receipt.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    // As printed, e.g. "GV 2% MLK 4L". Null for items added by hand.
    rawName: text('raw_name'),
    // Cleaned up, e.g. "Milk 2% 4L".
    name: text('name').notNull(),
    // Key from @walletwiz/validators (ITEM_SUB_CATEGORIES).
    subCategory: text('sub_category').notNull(),
    // A count, or a weight such as 1.245 kg.
    quantity: numeric('quantity', { precision: 10, scale: 3, mode: 'number' }).notNull(),
    // What was paid for the line, before tax and discounts on the whole receipt.
    // Negative for returns.
    totalCents: integer('total_cents').notNull(),
  },
  (table) => [index('receipt_item_receipt_id_idx').on(table.receiptId, table.position)],
);
