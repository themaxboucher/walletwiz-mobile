import { and, eq, isNull, sum } from '@walletwiz/db';
import type { Database } from '@walletwiz/db/client';
import { budgetAlert, transaction, transactionShare } from '@walletwiz/db/schema';
import { formatMoney } from '@walletwiz/validators';

import { getBudgets } from '../lib/budgets';
import { firstDay, isCurrentMonth, isInMonth } from '../lib/months';
import { getPushTokens, sendPush } from './push';

const ALERT_PERCENTS = [80, 100];

/** Warns you once when you reach 80% and 100% of your monthly or a category's budget. */
export async function notifyAboutBudgets(
  db: Database,
  {
    userId,
    currency,
    month,
    category,
  }: {
    userId: string;
    currency: string;
    /** 'YYYY-MM' */
    month: string;
    category: { id: string; name: string };
  },
) {
  const tokens = await getPushTokens(db, userId);
  if (tokens.length === 0 || !isCurrentMonth(month)) {
    return;
  }

  const [budgets, spending] = await Promise.all([
    getBudgets(db, userId, month),
    getSpending(db, userId, month),
  ]);
  const checks = [
    {
      categoryId: null,
      name: 'Monthly',
      spentCents: [...spending.values()].reduce((total, cents) => total + cents, 0),
      budgetCents: budgets.overallCents,
    },
    {
      categoryId: category.id,
      name: category.name,
      spentCents: spending.get(category.id) ?? 0,
      budgetCents: budgets.byCategory.get(category.id) ?? null,
    },
  ];

  for (const { categoryId, name, spentCents, budgetCents } of checks) {
    if (budgetCents === null) {
      continue;
    }
    const usedPercent = Math.floor((spentCents * 100) / budgetCents);
    const reached = ALERT_PERCENTS.filter((percent) => usedPercent >= percent);
    if (reached.length === 0) {
      continue;
    }
    const added = await db
      .insert(budgetAlert)
      .values(
        reached.map((percent) => ({
          userId,
          categoryId,
          month: firstDay(month),
          budgetCents,
          percent,
        })),
      )
      .onConflictDoNothing()
      .returning({ id: budgetAlert.id });
    if (added.length === 0) {
      continue; // You already know.
    }
    // Short titles, because a banner cuts them off after about 30 characters.
    const money = (cents: number) => formatMoney(cents, currency);
    await sendPush(db, tokens, {
      ...(usedPercent >= 100
        ? {
            title: `${name} budget used up`,
            body: `You’ve spent ${money(spentCents)} of ${money(budgetCents)} this month.`,
          }
        : {
            title: `${name} budget ${usedPercent}% used`,
            body: `${money(budgetCents - spentCents)} left this month.`,
          }),
      url: '/',
    });
  }
}

/** Your shares in a month, by category id. */
async function getSpending(db: Database, userId: string, month: string) {
  const rows = await db
    .select({
      categoryId: transactionShare.categoryId,
      cents: sum(transactionShare.shareCents).mapWith(Number),
    })
    .from(transactionShare)
    .innerJoin(transaction, eq(transaction.id, transactionShare.transactionId))
    .where(
      and(eq(transactionShare.userId, userId), isNull(transaction.deletedAt), isInMonth(month)),
    )
    .groupBy(transactionShare.categoryId);
  return new Map(rows.map(({ categoryId, cents }) => [categoryId, cents]));
}
