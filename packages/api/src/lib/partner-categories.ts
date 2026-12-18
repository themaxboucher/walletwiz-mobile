// Each person has their own categories, so a shared expense is in one of yours and one
// of your partner's.
import { alias, and, asc, desc, eq, isNull, or } from '@walletwiz/db';
import { category, transaction, transactionShare } from '@walletwiz/db/schema';

import { createCategory, hasName } from './categories';
import type { DatabaseSession } from './database';

type Category = typeof category.$inferSelect;

/** Where the partner's half of an expense in `own` goes. Adds a category if none fits. */
export async function findPartnerCategory(
  db: DatabaseSession,
  userId: string,
  partnerId: string,
  own: Category,
) {
  return (
    (await findLastUsed(db, userId, partnerId, own.id)) ??
    (await findMatch(db, partnerId, own)) ??
    (await createCategory(db, partnerId, own))
  );
}

/** The category the partner last had an expense in that you added to `ownCategoryId`. */
async function findLastUsed(
  db: DatabaseSession,
  userId: string,
  partnerId: string,
  ownCategoryId: string,
) {
  const partnerShare = alias(transactionShare, 'partner_share');
  const [found] = await db
    .select({ id: category.id })
    .from(transaction)
    .innerJoin(
      transactionShare,
      and(
        eq(transactionShare.transactionId, transaction.id),
        eq(transactionShare.userId, userId),
        eq(transactionShare.categoryId, ownCategoryId),
      ),
    )
    .innerJoin(
      partnerShare,
      and(eq(partnerShare.transactionId, transaction.id), eq(partnerShare.userId, partnerId)),
    )
    .innerJoin(category, eq(category.id, partnerShare.categoryId))
    .where(
      and(
        eq(transaction.createdBy, userId),
        isNull(transaction.deletedAt),
        isNull(category.archivedAt),
      ),
    )
    // The last one changed, so moving an older expense counts too.
    .orderBy(desc(transaction.updatedAt))
    .limit(1);
  return found?.id;
}

/** A category with the same name, or else one that's also for groceries. */
async function findMatch(
  db: DatabaseSession,
  userId: string,
  { name, isGroceries }: Pick<Category, 'name' | 'isGroceries'>,
) {
  const sameName = hasName(userId, name)!;
  const [match] = await db
    .select({ id: category.id })
    .from(category)
    .where(
      and(
        eq(category.userId, userId),
        isNull(category.archivedAt),
        or(sameName, isGroceries ? eq(category.isGroceries, true) : undefined),
      ),
    )
    .orderBy(desc(sameName), asc(category.position))
    .limit(1);
  return match?.id;
}
