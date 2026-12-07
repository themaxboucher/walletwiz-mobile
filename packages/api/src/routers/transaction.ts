import { and, eq, gte, lt } from '@walletwiz/db';
import { transaction } from '@walletwiz/db/schema';
import { monthSchema, transactionInputSchema } from '@walletwiz/validators';
import { z } from 'zod';

import {
  createExpense,
  isOwnExpense,
  selectExpenses,
  throwExpenseNotFound,
  updateExpense,
} from '../lib/expenses';
import { firstDay, firstDayOfNextMonth } from '../lib/months';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const transactionRouter = createTRPCRouter({
  /** Every expense in a month, newest first. */
  list: protectedProcedure
    .input(z.object({ month: monthSchema }))
    .query(({ ctx, input: { month } }) =>
      selectExpenses(
        ctx.db,
        ctx.session.user.id,
        and(
          gte(transaction.date, firstDay(month)),
          lt(transaction.date, firstDayOfNextMonth(month)),
        ),
      ),
    ),

  recent: protectedProcedure.query(({ ctx }) =>
    selectExpenses(ctx.db, ctx.session.user.id).limit(5),
  ),

  byId: protectedProcedure.input(z.object({ id: z.uuid() })).query(async ({ ctx, input }) => {
    const [found] = await selectExpenses(ctx.db, ctx.session.user.id, eq(transaction.id, input.id));
    return found ?? throwExpenseNotFound();
  }),

  create: protectedProcedure.input(transactionInputSchema).mutation(async ({ ctx, input }) => {
    const id = await ctx.db.transaction((tx) => createExpense(tx, ctx.session.user.id, input));
    return { id };
  }),

  update: protectedProcedure
    .input(transactionInputSchema.extend({ id: z.uuid() }))
    .mutation(async ({ ctx, input: { id, ...expense } }) => {
      await ctx.db.transaction((tx) => updateExpense(tx, ctx.session.user.id, id, expense));
    }),

  delete: protectedProcedure.input(z.object({ id: z.uuid() })).mutation(async ({ ctx, input }) => {
    const deleted = await ctx.db
      .update(transaction)
      .set({ deletedAt: new Date() })
      .where(isOwnExpense(ctx.session.user.id, input.id))
      .returning({ id: transaction.id });
    if (deleted.length === 0) {
      throwExpenseNotFound();
    }
  }),
});
