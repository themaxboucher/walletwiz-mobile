import { date, integer, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';

import { session, user } from './auth';
import { createdAt } from './columns';
import { category } from './spending';

/** Where to send a phone's notifications. Deleted with the session when it signs out. */
export const pushToken = pgTable('push_token', {
  // The primary key, because each session is one phone.
  sessionId: text('session_id')
    .primaryKey()
    .references(() => session.id, { onDelete: 'cascade' }),
  // From Expo's push service: "ExponentPushToken[…]".
  token: text('token').notNull().unique(),
});

/** Budget warnings already sent, so each is sent once. Changing a budget starts over. */
export const budgetAlert = pgTable(
  'budget_alert',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // Null means the overall monthly budget.
    categoryId: uuid('category_id').references(() => category.id, { onDelete: 'cascade' }),
    // First day of the month.
    month: date('month').notNull(),
    budgetCents: integer('budget_cents').notNull(),
    // How much of the budget was used: 80 or 100.
    percent: integer('percent').notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    unique('budget_alert_unique')
      .on(table.userId, table.categoryId, table.month, table.budgetCents, table.percent)
      .nullsNotDistinct(),
  ],
);
