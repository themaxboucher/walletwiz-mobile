// A shared category is two categories, one per person, with the same shared id.
import { randomUUID } from 'node:crypto';

import { TRPCError } from '@trpc/server';
import { and, asc, desc, eq, inArray, isNull, or } from '@walletwiz/db';
import { category } from '@walletwiz/db/schema';

import { createCategory, getOwnCategory, hasName } from './categories';
import type { DatabaseSession } from './database';
import type { Household } from './household';

type Partner = Household['partner'];

/** Pairs the user's category with the partner's matching one, or with a new copy. */
export async function shareCategory(
  db: DatabaseSession,
  userId: string,
  partner: Partner,
  categoryId: string,
) {
  const own = await getOwnCategory(db, userId, categoryId);
  if (own.sharedId) {
    return;
  }
  if (own.archivedAt) {
    throw new TRPCError({ code: 'CONFLICT', message: `You removed your "${own.name}" category.` });
  }
  const match = await findMatch(db, partner.id, own);
  if (match?.sharedId) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: `${partner.name} already shares a "${own.name}" category with you. Rename yours first.`,
    });
  }
  const partnerCategoryId = match?.id ?? (await createCategory(db, partner.id, own));
  await db
    .update(category)
    .set({ sharedId: randomUUID() })
    .where(inArray(category.id, [own.id, partnerCategoryId]));
}

/** Expenses that are already shared stay shared. */
export async function stopSharingCategory(db: DatabaseSession, userId: string, categoryId: string) {
  const { sharedId } = await getOwnCategory(db, userId, categoryId);
  if (sharedId) {
    await db.update(category).set({ sharedId: null }).where(eq(category.sharedId, sharedId));
  }
}

/** Shares groceries, unless neither person has a category for them. */
export async function shareGroceries(db: DatabaseSession, a: Partner, b: Partner) {
  for (const [owner, partner] of [
    [a, b],
    [b, a],
  ] as const) {
    const [groceries] = await db
      .select({ id: category.id })
      .from(category)
      .where(
        and(
          eq(category.userId, owner.id),
          eq(category.isGroceries, true),
          isNull(category.archivedAt),
        ),
      )
      .orderBy(asc(category.position))
      .limit(1);
    if (groceries) {
      await shareCategory(db, owner.id, partner, groceries.id);
      return;
    }
  }
}

/** The partner's side of a shared category. */
export async function getPartnerCategoryId(
  db: DatabaseSession,
  partnerId: string,
  sharedId: string,
) {
  const [found] = await db
    .select({ id: category.id })
    .from(category)
    .where(and(eq(category.userId, partnerId), eq(category.sharedId, sharedId)));
  return found?.id ?? null;
}

/** A category with the same name, or else one that's also for groceries. */
async function findMatch(
  db: DatabaseSession,
  userId: string,
  { name, isGroceries }: { name: string; isGroceries: boolean },
) {
  const sameName = hasName(userId, name)!;
  const [match] = await db
    .select({ id: category.id, sharedId: category.sharedId })
    .from(category)
    .where(
      and(
        eq(category.userId, userId),
        isNull(category.archivedAt),
        or(
          sameName,
          isGroceries ? and(eq(category.isGroceries, true), isNull(category.sharedId)) : undefined,
        ),
      ),
    )
    .orderBy(desc(sameName), asc(category.position))
    .limit(1);
  return match;
}
