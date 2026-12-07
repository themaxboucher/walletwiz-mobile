import { TRPCError } from '@trpc/server';
import { and, asc, eq, isNull, ne, sql } from '@walletwiz/db';
import type { Database } from '@walletwiz/db/client';
import { category, transaction, transactionShare } from '@walletwiz/db/schema';
import { categoryInputSchema, monthSchema } from '@walletwiz/validators';
import { z } from 'zod';

import { getBudgets, setBudget } from '../lib/budgets';
import {
  addDefaultCategoriesIfNew,
  createCategory,
  getOwnCategory,
  hasName,
  isGroceriesName,
} from '../lib/categories';
import { lockHousehold } from '../lib/household';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const categoryRouter = createTRPCRouter({
  /** Categories you can pick, in display order. New users get the defaults. */
  list: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    const categories = await listActive(ctx.db, userId);
    if (categories.length > 0) {
      return categories;
    }
    await addDefaultCategoriesIfNew(ctx.db, userId);
    return listActive(ctx.db, userId);
  }),

  create: protectedProcedure.input(categoryInputSchema).mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    await assertNameIsFree(ctx.db, userId, input.name);
    const id = await createCategory(ctx.db, userId, {
      ...input,
      isGroceries: isGroceriesName(input.name),
    });
    return { id };
  }),

  update: protectedProcedure
    .input(categoryInputSchema.extend({ id: z.uuid() }))
    .mutation(async ({ ctx, input: { id, ...values } }) => {
      const userId = ctx.session.user.id;
      await getOwnCategory(ctx.db, userId, id);
      await assertNameIsFree(ctx.db, userId, values.name, id);
      await ctx.db
        .update(category)
        // Renaming a category to Groceries marks it; renaming it away keeps the mark.
        .set(isGroceriesName(values.name) ? { ...values, isGroceries: true } : values)
        .where(eq(category.id, id));
    }),

  /** Hides a category and drops its budget from `month` on. Past months don't change. */
  archive: protectedProcedure
    .input(z.object({ id: z.uuid(), month: monthSchema }))
    .mutation(async ({ ctx, input: { id, month } }) => {
      const userId = ctx.session.user.id;
      const budgets = await getBudgets(ctx.db, userId, month);

      await ctx.db.transaction(async (tx) => {
        const household = await lockHousehold(tx, userId);
        const { name, sharedId } = await getOwnCategory(tx, userId, id);
        if (household && sharedId) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `You share "${name}" with ${household.partner.name}. Stop sharing it under Household first.`,
          });
        }
        await tx.update(category).set({ archivedAt: new Date() }).where(eq(category.id, id));
        if (budgets.byCategory.has(id)) {
          await setBudget(tx, { userId, categoryId: id, month, amountCents: null });
        }
      });
    }),
});

function listActive(db: Database, userId: string) {
  return db
    .select({
      id: category.id,
      name: category.name,
      icon: category.icon,
      color: category.color,
      isShared: sql<boolean>`${category.sharedId} is not null`,
      // A new category counts as just used, so it shows up first when adding an expense.
      lastUsedAt: sql`coalesce(max(${transaction.createdAt}), ${category.createdAt})`.mapWith(
        category.createdAt,
      ),
    })
    .from(category)
    .leftJoin(transactionShare, eq(transactionShare.categoryId, category.id))
    .leftJoin(
      transaction,
      and(eq(transaction.id, transactionShare.transactionId), isNull(transaction.deletedAt)),
    )
    .where(and(eq(category.userId, userId), isNull(category.archivedAt)))
    .groupBy(category.id)
    .orderBy(asc(category.position), asc(category.name));
}

async function assertNameIsFree(db: Database, userId: string, name: string, exceptId?: string) {
  const [taken] = await db
    .select({ id: category.id })
    .from(category)
    .where(
      and(
        hasName(userId, name),
        isNull(category.archivedAt),
        exceptId ? ne(category.id, exceptId) : undefined,
      ),
    )
    .limit(1);
  if (taken) {
    throw new TRPCError({ code: 'CONFLICT', message: `You already have a "${name}" category.` });
  }
}
