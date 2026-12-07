import { TRPCError } from '@trpc/server';
import { and, desc, eq, isNotNull, max, sql } from '@walletwiz/db';
import { category } from '@walletwiz/db/schema';
import { DEFAULT_CATEGORIES } from '@walletwiz/validators';

import type { DatabaseSession } from './database';

/** The user's category, archived or not. Throws if it isn't theirs. */
export async function getOwnCategory(db: DatabaseSession, userId: string, id: string) {
  const [owned] = await db
    .select()
    .from(category)
    .where(and(eq(category.id, id), eq(category.userId, userId)));
  if (!owned) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'That category no longer exists.' });
  }
  return owned;
}

/** The name must not be in use. Returns the category's id. */
export async function createCategory(
  db: DatabaseSession,
  userId: string,
  {
    name,
    icon,
    color,
    isGroceries,
  }: Pick<typeof category.$inferSelect, 'name' | 'icon' | 'color' | 'isGroceries'>,
) {
  // Reusing an archived category's name brings it back with its history.
  const [archived] = await db
    .select({ id: category.id })
    .from(category)
    .where(and(hasName(userId, name), isNotNull(category.archivedAt)))
    .orderBy(desc(category.archivedAt))
    .limit(1);
  if (archived) {
    await db
      .update(category)
      .set({ name, icon, color, archivedAt: null })
      .where(eq(category.id, archived.id));
    return archived.id;
  }

  const [last] = await db
    .select({ position: max(category.position) })
    .from(category)
    .where(eq(category.userId, userId));
  const [created] = await db
    .insert(category)
    .values({ name, icon, color, isGroceries, userId, position: (last?.position ?? 0) + 1 })
    .returning({ id: category.id });
  return created!.id;
}

export async function addDefaultCategoriesIfNew(db: DatabaseSession, userId: string) {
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

export function isGroceriesName(name: string) {
  return name.toLowerCase() === 'groceries';
}

export function hasName(userId: string, name: string) {
  return and(eq(category.userId, userId), eq(sql`lower(${category.name})`, name.toLowerCase()));
}
