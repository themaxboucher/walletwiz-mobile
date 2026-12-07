import { TRPCError } from '@trpc/server';
import { and, asc, desc, eq, isNotNull, isNull, max, ne, sql } from '@walletwiz/db';
import type { Database } from '@walletwiz/db/client';
import { category, transaction } from '@walletwiz/db/schema';
import { categoryInputSchema, DEFAULT_CATEGORIES, monthSchema } from '@walletwiz/validators';
import { z } from 'zod';

import { getBudgets, setBudget } from '../lib/budgets';
import { assertOwnsCategory } from '../lib/categories';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const categoryRouter = createTRPCRouter({
  /** Categories you can pick, in display order. New users get the defaults. */
  list: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    const categories = await listActive(ctx.db, userId);
    if (categories.length > 0) {
      return categories;
    }
    await addDefaultsIfNew(ctx.db, userId);
    return listActive(ctx.db, userId);
  }),

  create: protectedProcedure.input(categoryInputSchema).mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    await assertNameIsFree(ctx.db, userId, input.name);

    // Reusing an archived category's name brings it back with its history.
    const [archived] = await ctx.db
      .select({ id: category.id })
      .from(category)
      .where(and(hasName(userId, input.name), isNotNull(category.archivedAt)))
      .orderBy(desc(category.archivedAt))
      .limit(1);
    if (archived) {
      await ctx.db
        .update(category)
        .set({ ...input, archivedAt: null })
        .where(eq(category.id, archived.id));
      return { id: archived.id };
    }

    const [last] = await ctx.db
      .select({ position: max(category.position) })
      .from(category)
      .where(eq(category.userId, userId));
    const [created] = await ctx.db
      .insert(category)
      .values({
        ...input,
        userId,
        position: (last?.position ?? 0) + 1,
        isGroceries: isGroceriesName(input.name),
      })
      .returning({ id: category.id });
    return { id: created!.id };
  }),

  update: protectedProcedure
    .input(categoryInputSchema.extend({ id: z.uuid() }))
    .mutation(async ({ ctx, input: { id, ...values } }) => {
      const userId = ctx.session.user.id;
      await assertOwnsCategory(ctx.db, userId, id);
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
      await assertOwnsCategory(ctx.db, userId, id);
      const budgets = await getBudgets(ctx.db, userId, month);

      await ctx.db.transaction(async (tx) => {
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
      // A new category counts as just used, so it shows up first when adding an expense.
      lastUsedAt: sql`coalesce(max(${transaction.createdAt}), ${category.createdAt})`.mapWith(
        category.createdAt,
      ),
    })
    .from(category)
    .leftJoin(
      transaction,
      and(eq(transaction.categoryId, category.id), isNull(transaction.deletedAt)),
    )
    .where(and(eq(category.userId, userId), isNull(category.archivedAt)))
    .groupBy(category.id)
    .orderBy(asc(category.position), asc(category.name));
}

async function addDefaultsIfNew(db: Database, userId: string) {
  const existing = await db.$count(category, eq(category.userId, userId));
  if (existing > 0) {
    return;
  }
  await db
    .insert(category)
    .values(
      DEFAULT_CATEGORIES.map((values, position) => ({
        ...values,
        userId,
        position,
        isGroceries: isGroceriesName(values.name),
      })),
    )
    // Two first requests can arrive together; the unique name index keeps one set.
    .onConflictDoNothing();
}

function isGroceriesName(name: string) {
  return name.toLowerCase() === 'groceries';
}

function hasName(userId: string, name: string) {
  return and(eq(category.userId, userId), eq(sql`lower(${category.name})`, name.toLowerCase()));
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
