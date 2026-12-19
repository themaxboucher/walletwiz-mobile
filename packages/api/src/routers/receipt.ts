import { TRPCError } from '@trpc/server';
import { and, asc, desc, eq, ne } from '@walletwiz/db';
import { receipt, receiptItem, transaction } from '@walletwiz/db/schema';
import { saveReceiptSchema } from '@walletwiz/validators';
import { z } from 'zod';

import { createExpense, selectExpenses, updateExpense } from '../lib/expenses';
import { findMerchantDomain } from '../lib/merchants';
import { notifyAboutExpense } from '../notifications/expense';
import { isVisibleReceipt } from '../receipts/access';
import { itemSubCategory, replaceItems } from '../receipts/items';
import { isStuck } from '../receipts/service';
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
        merchantName: receipt.merchantName,
        totalCents: receipt.totalCents,
      })
      .from(receipt)
      .where(and(eq(receipt.userId, ctx.session.user.id), ne(receipt.status, 'saved')))
      .orderBy(desc(receipt.createdAt));
    return rows.map(({ processingStartedAt, status, ...row }) => ({
      ...row,
      // App builds from before stores became merchants. Remove once the phones have a newer build.
      storeName: row.merchantName,
      status: isStuck({ status, processingStartedAt }) ? ('failed' as const) : status,
    }));
  }),

  /** What the review form starts from: the saved expense, or what the model read. */
  byId: protectedProcedure.input(byId).query(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    const [found] = await ctx.db
      .select()
      .from(receipt)
      .where(isVisibleReceipt(ctx.db, userId, input.id));
    if (!found) {
      throwNotFound();
    }
    const [items, expenses, knownDomain] = await Promise.all([
      ctx.db
        .select({
          rawName: receiptItem.rawName,
          name: receiptItem.name,
          subCategory: itemSubCategory,
          quantity: receiptItem.quantity,
          totalCents: receiptItem.totalCents,
        })
        .from(receiptItem)
        .where(eq(receiptItem.receiptId, found.id))
        .orderBy(asc(receiptItem.position)),
      found.transactionId
        ? selectExpenses(ctx.db, userId, eq(transaction.id, found.transactionId))
        : [],
      found.merchantName ? findMerchantDomain(ctx.db, userId, found.merchantName) : null,
    ]);
    const expense = expenses[0] ?? null;
    if (found.transactionId && !expense) {
      throwNotFound(); // Its expense was deleted.
    }
    const stuck = isStuck(found);
    const merchantName = expense ? expense.merchantName : found.merchantName;
    return {
      id: found.id,
      status: stuck ? ('failed' as const) : found.status,
      failureMessage: stuck ? 'Reading this receipt took too long.' : found.failureMessage,
      pageCount: found.pageKeys.length,
      expense,
      totalCents: expense ? expense.totalCents : found.totalCents,
      merchantName,
      // A logo you've already given this merchant wins over what the model thinks.
      merchantDomain: expense ? expense.merchantDomain : (knownDomain ?? found.merchantDomain),
      // App builds from before stores became merchants. Remove once the phones have a newer build.
      storeName: merchantName,
      date: expense ? expense.date : found.date,
      suggestedCategoryId: found.suggestedCategoryId,
      discountCents: found.discountCents,
      taxCents: found.taxCents,
      feesCents: found.feesCents,
      // App builds from before items lost their discount still subtract one.
      // Remove once the phones have a newer build.
      items: items.map((item) => ({ ...item, discountCents: 0 })),
    };
  }),

  /** Turns the receipt into an expense, or updates the one it already has. */
  save: protectedProcedure
    .input(saveReceiptSchema)
    .mutation(async ({ ctx, input: { id, items, ...expense } }) => {
      const userId = ctx.session.user.id;
      const saved = await ctx.db.transaction(async (tx) => {
        // Locked, so two taps on Save can't create two expenses. Whether you can see it
        // depends on its expense, so that's checked after waiting for the lock.
        await tx.select({ id: receipt.id }).from(receipt).where(eq(receipt.id, id)).for('update');
        const [found] = await tx
          .select({ transactionId: receipt.transactionId })
          .from(receipt)
          .where(isVisibleReceipt(tx, userId, id));
        if (!found) {
          throwNotFound();
        }
        await replaceItems(tx, id, items);
        if (found.transactionId) {
          const becameShared = await updateExpense(tx, userId, found.transactionId, expense);
          return {
            id: found.transactionId,
            newToPartner: becameShared ? ('shared' as const) : null,
          };
        }
        const transactionId = await createExpense(tx, userId, expense);
        await tx.update(receipt).set({ status: 'saved', transactionId }).where(eq(receipt.id, id));
        return { id: transactionId, newToPartner: 'added' as const };
      });
      ctx.runInBackground(() => notifyAboutExpense(ctx.db, { ...saved, changedBy: userId }));
    }),

  retry: protectedProcedure
    .input(byId)
    .mutation(({ ctx, input }) => ctx.receipts.retry(ctx.session.user.id, input.id)),

  discard: protectedProcedure
    .input(byId)
    .mutation(({ ctx, input }) => ctx.receipts.discard(ctx.session.user.id, input.id)),
});

function throwNotFound(): never {
  throw new TRPCError({ code: 'NOT_FOUND', message: 'That receipt no longer exists.' });
}
