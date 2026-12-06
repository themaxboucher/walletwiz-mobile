import { TRPCError } from '@trpc/server';
import { and, desc, eq, gte, isNull, lt, type SQL } from '@walletwiz/db';
import type { Database } from '@walletwiz/db/client';
import { category, store, transaction, transactionShare } from '@walletwiz/db/schema';
import { monthSchema, transactionInputSchema } from '@walletwiz/validators';
import { z } from 'zod';

import { assertOwnsCategory } from '../lib/categories';
import { firstDay, firstDayOfNextMonth } from '../lib/months';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const transactionRouter = createTRPCRouter({
  /** Every expense in a month, newest first. */
  list: protectedProcedure
    .input(z.object({ month: monthSchema }))
    .query(({ ctx, input: { month } }) =>
      selectTransactions(
        ctx.db,
        ctx.session.user.id,
        and(
          gte(transaction.date, firstDay(month)),
          lt(transaction.date, firstDayOfNextMonth(month)),
        ),
      ),
    ),

  recent: protectedProcedure.query(({ ctx }) =>
    selectTransactions(ctx.db, ctx.session.user.id).limit(5),
  ),

  byId: protectedProcedure.input(z.object({ id: z.uuid() })).query(async ({ ctx, input }) => {
    const [found] = await selectTransactions(
      ctx.db,
      ctx.session.user.id,
      eq(transaction.id, input.id),
    );
    return found ?? throwNotFound();
  }),

  create: protectedProcedure.input(transactionInputSchema).mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    await assertOwnsCategory(ctx.db, userId, input.categoryId);

    return ctx.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(transaction)
        .values({
          paidBy: userId,
          categoryId: input.categoryId,
          storeId: await saveStore(tx, userId, input.storeName, input.categoryId),
          date: input.date,
          totalCents: input.amountCents,
          note: input.note || null,
        })
        .returning({ id: transaction.id });
      const { id } = created!;
      await tx
        .insert(transactionShare)
        .values({ transactionId: id, userId, shareCents: input.amountCents });
      return { id };
    });
  }),

  update: protectedProcedure
    .input(transactionInputSchema.extend({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      await assertOwnsCategory(ctx.db, userId, input.categoryId);

      await ctx.db.transaction(async (tx) => {
        const updated = await tx
          .update(transaction)
          .set({
            categoryId: input.categoryId,
            storeId: await saveStore(tx, userId, input.storeName, input.categoryId),
            date: input.date,
            totalCents: input.amountCents,
            note: input.note || null,
          })
          .where(isOwn(userId, input.id))
          .returning({ id: transaction.id });
        if (updated.length === 0) {
          throwNotFound();
        }
        await tx
          .update(transactionShare)
          .set({ shareCents: input.amountCents })
          .where(
            and(eq(transactionShare.transactionId, input.id), eq(transactionShare.userId, userId)),
          );
      });
    }),

  delete: protectedProcedure.input(z.object({ id: z.uuid() })).mutation(async ({ ctx, input }) => {
    const deleted = await ctx.db
      .update(transaction)
      .set({ deletedAt: new Date() })
      .where(isOwn(ctx.session.user.id, input.id))
      .returning({ id: transaction.id });
    if (deleted.length === 0) {
      throwNotFound();
    }
  }),
});

/** Expenses the user has a share in, newest first. */
function selectTransactions(db: Database, userId: string, where?: SQL) {
  return db
    .select({
      id: transaction.id,
      date: transaction.date,
      amountCents: transactionShare.shareCents,
      note: transaction.note,
      category: {
        id: category.id,
        name: category.name,
        icon: category.icon,
        color: category.color,
      },
      storeName: store.name,
    })
    .from(transaction)
    .innerJoin(
      transactionShare,
      and(eq(transactionShare.transactionId, transaction.id), eq(transactionShare.userId, userId)),
    )
    .innerJoin(category, eq(category.id, transaction.categoryId))
    .leftJoin(store, eq(store.id, transaction.storeId))
    .where(and(isNull(transaction.deletedAt), where))
    .orderBy(desc(transaction.date), desc(transaction.createdAt));
}

function isOwn(userId: string, id: string) {
  return and(eq(transaction.id, id), eq(transaction.paidBy, userId), isNull(transaction.deletedAt));
}

/** Finds or creates the store and remembers its category for next time. */
async function saveStore(
  db: Pick<Database, 'insert'>,
  userId: string,
  storeName: string,
  categoryId: string,
) {
  const name = storeName.replace(/\s+/g, ' ');
  if (!name) {
    return null;
  }
  const latest = { name, lastCategoryId: categoryId, lastUsedAt: new Date() };
  const [saved] = await db
    .insert(store)
    .values({ ...latest, userId, normalizedName: name.toLowerCase() })
    .onConflictDoUpdate({ target: [store.userId, store.normalizedName], set: latest })
    .returning({ id: store.id });
  return saved!.id;
}

function throwNotFound(): never {
  throw new TRPCError({ code: 'NOT_FOUND', message: 'That expense no longer exists.' });
}
