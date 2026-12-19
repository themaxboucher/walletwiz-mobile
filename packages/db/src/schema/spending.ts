// Money is always integer cents. Expense dates are calendar dates ('YYYY-MM-DD'),
// not timestamps, so an expense never changes month with the timezone.
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { user } from './auth';
import { createdAt, updatedAt } from './columns';
import { household } from './household';

const ownerId = () =>
  text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' });

export const category = pgTable(
  'category',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    name: text('name').notNull(),
    // Keys from @walletwiz/validators (CATEGORY_ICONS, CATEGORY_COLORS).
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    position: integer('position').notNull(),
    // Counts toward the Groceries tab. Stays set when the category is renamed.
    isGroceries: boolean('is_groceries').notNull().default(false),
    // Whether the expenses you add here start out shared with your partner. Each expense
    // can still be shared or private.
    startsShared: boolean('starts_shared').notNull().default(false),
    // Archived categories can't be picked any more but keep their past expenses.
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('category_active_name_idx')
      .on(table.userId, sql`lower(${table.name})`)
      .where(sql`${table.archivedAt} is null`),
  ],
);

/**
 * A budget applies from its month until a later row replaces it, so editing a
 * budget never rewrites past months.
 */
export const budget = pgTable(
  'budget',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    // Null means the overall monthly budget.
    categoryId: uuid('category_id').references(() => category.id, { onDelete: 'cascade' }),
    // Null means the budget was removed from this month on.
    amountCents: integer('amount_cents'),
    // First day of the month.
    effectiveFrom: date('effective_from').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    unique('budget_scope_month_unique')
      .on(table.userId, table.categoryId, table.effectiveFrom)
      .nullsNotDistinct(),
    check('budget_amount_positive', sql`${table.amountCents} > 0`),
    check('budget_first_of_month', sql`extract(day from ${table.effectiveFrom}) = 1`),
  ],
);

/** Where an expense was paid: a shop, a gym, a subscription. Each person has their own. */
export const merchant = pgTable(
  'merchant',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    name: text('name').notNull(),
    // Lowercased with single spaces, so "Costco" and "costco " are one merchant.
    normalizedName: text('normalized_name').notNull(),
    // Its website, such as 'costco.com', which is all a logo needs. Null shows no logo.
    domain: text('domain'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [unique('merchant_user_name_unique').on(table.userId, table.normalizedName)],
);

export const transaction = pgTable(
  'transaction',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    paidBy: text('paid_by')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // Set while it's shared: split between the members of this household.
    householdId: uuid('household_id').references(() => household.id),
    merchantId: uuid('merchant_id').references(() => merchant.id, { onDelete: 'set null' }),
    date: date('date').notNull(),
    totalCents: integer('total_cents').notNull(),
    note: text('note'),
    createdBy: text('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // Who last edited it. Null if nobody has.
    updatedBy: text('updated_by').references(() => user.id, { onDelete: 'set null' }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('transaction_paid_by_date_idx').on(table.paidBy, table.date),
    index('transaction_household_id_idx').on(table.householdId),
    check('transaction_total_positive', sql`${table.totalCents} > 0`),
  ],
);

/**
 * How much of a transaction counts as each person's spending, and in which of their
 * categories. A private expense has one row, a shared one has two. "What I spent" is
 * always the sum of my share rows, never transaction.total_cents.
 */
export const transactionShare = pgTable(
  'transaction_share',
  {
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => transaction.id, { onDelete: 'cascade' }),
    userId: ownerId(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => category.id),
    shareCents: integer('share_cents').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.transactionId, table.userId] }),
    index('transaction_share_user_id_idx').on(table.userId),
    index('transaction_share_category_id_idx').on(table.categoryId),
    check('transaction_share_not_negative', sql`${table.shareCents} >= 0`),
  ],
);
