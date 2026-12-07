// A household is two people who split some of their expenses. It starts when the
// second person joins and ends for both at once, so it never has one member.
import { sql } from 'drizzle-orm';
import { check, date, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { user } from './auth';
import { createdAt } from './columns';

/** Kept after the members unlink, because past expenses still point to it. */
export const household = pgTable('household', {
  id: uuid('id').primaryKey().defaultRandom(),
  // The day they linked. Expenses dated earlier aren't shared.
  startsOn: date('starts_on').notNull(),
  createdAt: createdAt(),
});

const householdId = () =>
  uuid('household_id')
    .notNull()
    .references(() => household.id, { onDelete: 'cascade' });

/** The two people linked right now. Both rows are deleted when they unlink. */
export const householdMember = pgTable(
  'household_member',
  {
    // The primary key, so nobody is in two households.
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    householdId: householdId(),
  },
  (table) => [index('household_member_household_id_idx').on(table.householdId)],
);

/** A code that lets one person link with `userId`. Deleted once it's used. */
export const householdInvite = pgTable('household_invite', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  code: text('code').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

/** Money one member gave the other to pay back what they owed. */
export const settlement = pgTable(
  'settlement',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    householdId: householdId(),
    // The other member received it.
    paidBy: text('paid_by')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    amountCents: integer('amount_cents').notNull(),
    date: date('date').notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index('settlement_household_id_idx').on(table.householdId),
    check('settlement_amount_positive', sql`${table.amountCents} > 0`),
  ],
);
