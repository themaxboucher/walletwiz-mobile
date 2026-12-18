import { eq } from '@walletwiz/db';
import { transaction } from '@walletwiz/db/schema';
import { monthSchema, transactionInputSchema } from '@walletwiz/validators';
import { z } from 'zod';

import {
  createExpense,
  deleteExpense,
  selectExpenses,
  throwExpenseNotFound,
  updateExpense,
} from '../lib/expenses';
import { isInMonth } from '../lib/months';
import { notifyAboutExpense } from '../notifications/expense';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const transactionRouter = createTRPCRouter({
  /** Every expense in a month, newest first. */
  list: protectedProcedure
    .input(z.object({ month: monthSchema }))
    .query(({ ctx, input: { month } }) =>
      selectExpenses(ctx.db, ctx.session.user.id, isInMonth(month)),
    ),

  recent: protectedProcedure.query(({ ctx }) =>
    selectExpenses(ctx.db, ctx.session.user.id).limit(5),
  ),

  byId: protectedProcedure.input(z.object({ id: z.uuid() })).query(async ({ ctx, input }) => {
    const [found] = await selectExpenses(ctx.db, ctx.session.user.id, eq(transaction.id, input.id));
    return found ?? throwExpenseNotFound();
  }),

  create: protectedProcedure.input(transactionInputSchema).mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    const id = await ctx.db.transaction((tx) => createExpense(tx, userId, input));
    ctx.runInBackground(() =>
      notifyAboutExpense(ctx.db, { id, changedBy: userId, newToPartner: 'added' }),
    );
    return { id };
  }),

  update: protectedProcedure
    .input(transactionInputSchema.extend({ id: z.uuid() }))
    .mutation(async ({ ctx, input: { id, ...expense } }) => {
      const userId = ctx.session.user.id;
      const becameShared = await ctx.db.transaction((tx) => updateExpense(tx, userId, id, expense));
      ctx.runInBackground(() =>
        notifyAboutExpense(ctx.db, {
          id,
          changedBy: userId,
          newToPartner: becameShared ? 'shared' : null,
        }),
      );
    }),

  delete: protectedProcedure.input(z.object({ id: z.uuid() })).mutation(async ({ ctx, input }) => {
    await ctx.db.transaction((tx) => deleteExpense(tx, ctx.session.user.id, input.id));
  }),
});
