import { TRPCError } from '@trpc/server';
import { and, asc, desc, eq, ne, sql } from '@walletwiz/db';
import { receipt, receiptItem, transaction } from '@walletwiz/db/schema';
import { type ItemSubCategory, saveReceiptSchema } from '@walletwiz/validators';
import { z } from 'zod';

import { createExpense, selectExpenses, updateExpense } from '../lib/expenses';
import { isStuck, replaceItems } from '../receipts/service';
import { createTRPCRouter, protectedProcedure } from '../trpc';

const byId = z.object({ id: z.uuid() });

// Photos are uploaded and downloaded through apps/server's /api/receipts routes.
export const receiptRouter = createTRPCRouter({
  /** Receipts that aren't expenses yet, newest first. */
  pending: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: receipt.id,
        status: receipt.status,
        processingStartedAt: receipt.processingStartedAt,
        storeName: receipt.storeName,
        totalCents: receipt.totalCents,
      })
      .from(receipt)
      .where(and(eq(receipt.userId, ctx.session.user.id), ne(receipt.status, 'saved')))
      .orderBy(desc(receipt.createdAt));
    return rows.map(({ processingStartedAt, status, ...row }) => ({
      ...row,
      status: isStuck({ status, processingStartedAt }) ? ('failed' as const) : status,
    }));
  }),

  /** What the review form starts from: the saved expense, or what the model read. */
  byId: protectedProcedure.input(byId).query(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    const [found] = await ctx.db.select().from(receipt).where(isOwn(userId, input.id));
    if (!found) {
      throwNotFound();
    }
    const [items, expenses] = await Promise.all([
      ctx.db
        .select({
          rawName: receiptItem.rawName,
          name: receiptItem.name,
          // Only validated values are ever stored.
          subCategory: sql<ItemSubCategory>`${receiptItem.subCategory}`,
          quantity: receiptItem.quantity,
          totalCents: receiptItem.totalCents,
          discountCents: receiptItem.discountCents,
        })
        .from(receiptItem)
        .where(eq(receiptItem.receiptId, found.id))
        .orderBy(asc(receiptItem.position)),
      found.transactionId
        ? selectExpenses(ctx.db, userId, eq(transaction.id, found.transactionId))
        : [],
    ]);
    const expense = expenses[0] ?? null;
    if (found.transactionId && !expense) {
      throwNotFound(); // Its expense was deleted.
    }
    const stuck = isStuck(found);
    return {
      id: found.id,
      status: stuck ? ('failed' as const) : found.status,
      failureMessage: stuck ? 'Reading this receipt took too long.' : found.failureMessage,
      pageCount: found.pageKeys.length,
      expense,
      amountCents: expense ? expense.amountCents : found.totalCents,
      storeName: expense ? expense.storeName : found.storeName,
      date: expense ? expense.date : found.date,
      suggestedCategoryId: found.suggestedCategoryId,
      discountCents: found.discountCents,
      taxCents: found.taxCents,
      feesCents: found.feesCents,
      items,
    };
  }),

  /** Turns the receipt into an expense, or updates the one it already has. */
  save: protectedProcedure
    .input(saveReceiptSchema)
    .mutation(async ({ ctx, input: { id, items, ...expense } }) => {
      const userId = ctx.session.user.id;
      await ctx.db.transaction(async (tx) => {
        // Locked, so two taps on Save can't create two expenses.
        const [found] = await tx
          .select({ transactionId: receipt.transactionId })
          .from(receipt)
          .where(isOwn(userId, id))
          .for('update');
        if (!found) {
          throwNotFound();
        }
        if (found.transactionId) {
          await updateExpense(tx, userId, found.transactionId, expense);
        } else {
          const transactionId = await createExpense(tx, userId, expense);
          await tx
            .update(receipt)
            .set({ status: 'saved', transactionId })
            .where(eq(receipt.id, id));
        }
        await replaceItems(tx, id, items);
      });
    }),

  retry: protectedProcedure
    .input(byId)
    .mutation(({ ctx, input }) => ctx.receipts.retry(ctx.session.user.id, input.id)),

  discard: protectedProcedure
    .input(byId)
    .mutation(({ ctx, input }) => ctx.receipts.discard(ctx.session.user.id, input.id)),
});

function isOwn(userId: string, id: string) {
  return and(eq(receipt.id, id), eq(receipt.userId, userId));
}

function throwNotFound(): never {
  throw new TRPCError({ code: 'NOT_FOUND', message: 'That receipt no longer exists.' });
}
