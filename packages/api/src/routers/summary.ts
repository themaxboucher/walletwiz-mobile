import { and, eq, gte, inArray, isNull, lt, sum } from '@walletwiz/db';
import { category, transaction, transactionShare } from '@walletwiz/db/schema';
import { monthSchema } from '@walletwiz/validators';
import { z } from 'zod';

import { getBudgets } from '../lib/budgets';
import { firstDay, firstDayOfNextMonth } from '../lib/months';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const summaryRouter = createTRPCRouter({
  /** Your spending in a month against your budgets. Counts only your shares. */
  month: protectedProcedure
    .input(z.object({ month: monthSchema }))
    .query(async ({ ctx, input: { month } }) => {
      const userId = ctx.session.user.id;

      const [budgets, spending] = await Promise.all([
        getBudgets(ctx.db, userId, month),
        ctx.db
          .select({
            categoryId: transaction.categoryId,
            date: transaction.date,
            cents: sum(transactionShare.shareCents).mapWith(Number),
          })
          .from(transactionShare)
          .innerJoin(transaction, eq(transaction.id, transactionShare.transactionId))
          .where(
            and(
              eq(transactionShare.userId, userId),
              isNull(transaction.deletedAt),
              gte(transaction.date, firstDay(month)),
              lt(transaction.date, firstDayOfNextMonth(month)),
            ),
          )
          .groupBy(transaction.categoryId, transaction.date),
      ]);

      const spentByDate: Record<string, number> = {};
      const spentByCategory = new Map<string, number>();
      let spentCents = 0;
      for (const { categoryId, date, cents } of spending) {
        spentByDate[date] = (spentByDate[date] ?? 0) + cents;
        spentByCategory.set(categoryId, (spentByCategory.get(categoryId) ?? 0) + cents);
        spentCents += cents;
      }

      // Only categories with spending or a budget this month.
      const categoryIds = [...new Set([...spentByCategory.keys(), ...budgets.byCategory.keys()])];
      const categories = await ctx.db
        .select({
          id: category.id,
          name: category.name,
          icon: category.icon,
          color: category.color,
        })
        .from(category)
        .where(inArray(category.id, categoryIds));

      return {
        spentCents,
        budgetCents: budgets.overallCents,
        spentByDate,
        categories: categories
          .map((row) => ({
            ...row,
            spentCents: spentByCategory.get(row.id) ?? 0,
            budgetCents: budgets.byCategory.get(row.id) ?? null,
          }))
          .sort((a, b) => b.spentCents - a.spentCents || a.name.localeCompare(b.name)),
      };
    }),
});
