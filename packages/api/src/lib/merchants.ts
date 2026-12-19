import { TRPCError } from '@trpc/server';
import { alias, and, asc, count, desc, eq, isNull, ne, sql } from '@walletwiz/db';
import { merchant, transaction, transactionShare } from '@walletwiz/db/schema';
import type { MerchantInput } from '@walletwiz/validators';

import type { DatabaseSession } from './database';

/** The user's own merchant with the same name as the expense's. Join it with `isOwnMerchant`. */
export const ownMerchant = alias(merchant, 'own_merchant');

export function isOwnMerchant(userId: string) {
  return and(
    eq(ownMerchant.userId, userId),
    eq(ownMerchant.normalizedName, merchant.normalizedName),
  );
}

/** The logo you chose for a merchant wins over the one your partner chose. */
export const shownDomain = sql<string | null>`coalesce(${ownMerchant.domain}, ${merchant.domain})`;

/** Merchants of expenses the user has a share in, most recently used first. */
export function listMerchants(db: DatabaseSession, userId: string) {
  const latest = db
    .selectDistinctOn([merchant.normalizedName], {
      id: merchant.id,
      name: merchant.name,
      domain: shownDomain.as('shown_domain'),
      lastCategoryId: transactionShare.categoryId,
      usedAt: transaction.createdAt,
    })
    .from(transactionShare)
    .innerJoin(transaction, eq(transaction.id, transactionShare.transactionId))
    .innerJoin(merchant, eq(merchant.id, transaction.merchantId))
    .leftJoin(ownMerchant, isOwnMerchant(userId))
    .where(and(eq(transactionShare.userId, userId), isNull(transaction.deletedAt)))
    .orderBy(merchant.normalizedName, desc(transaction.createdAt))
    .as('latest');
  return db
    .select({
      id: latest.id,
      name: latest.name,
      domain: latest.domain,
      lastCategoryId: latest.lastCategoryId,
    })
    .from(latest)
    .orderBy(desc(latest.usedAt))
    .limit(100);
}

/** The merchants a user can rename, by name. Leaves out ones without expenses. */
export function listOwnMerchants(db: DatabaseSession, userId: string) {
  return db
    .select({
      id: merchant.id,
      name: merchant.name,
      domain: merchant.domain,
      expenseCount: count(),
    })
    .from(merchant)
    .innerJoin(transaction, eq(transaction.merchantId, merchant.id))
    .where(and(eq(merchant.userId, userId), isNull(transaction.deletedAt)))
    .groupBy(merchant.id)
    .orderBy(asc(merchant.normalizedName));
}

/** The website of the user's merchant with this name, if it has one. */
export async function findMerchantDomain(db: DatabaseSession, userId: string, name: string) {
  const [found] = await db
    .select({ domain: merchant.domain })
    .from(merchant)
    .where(and(eq(merchant.userId, userId), eq(merchant.normalizedName, normalize(name))));
  return found?.domain ?? null;
}

/**
 * Finds or creates the user's merchant with this name. Returns its id. Without a domain,
 * a merchant that has one keeps it.
 */
export async function saveMerchant(
  db: DatabaseSession,
  userId: string,
  { name: typedName, domain }: { name: string; domain?: string | null },
) {
  const name = withSingleSpaces(typedName);
  if (!name) {
    return null;
  }
  const [saved] = await db
    .insert(merchant)
    .values({ name, userId, domain, normalizedName: normalize(name) })
    .onConflictDoUpdate({
      target: [merchant.userId, merchant.normalizedName],
      set: domain ? { name, domain } : { name },
    })
    .returning({ id: merchant.id });
  return saved!.id;
}

/** Changes the name and logo of a merchant, and so of all its expenses. */
export async function updateMerchant(
  db: DatabaseSession,
  userId: string,
  { id, name: typedName, domain }: MerchantInput & { id: string },
) {
  const [owned] = await db
    .select({ id: merchant.id })
    .from(merchant)
    .where(and(eq(merchant.id, id), eq(merchant.userId, userId)));
  if (!owned) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'That merchant no longer exists.' });
  }

  const name = withSingleSpaces(typedName);
  const normalizedName = normalize(name);
  const [sameName] = await db
    .select({ id: merchant.id })
    .from(merchant)
    .where(
      and(
        eq(merchant.userId, userId),
        eq(merchant.normalizedName, normalizedName),
        ne(merchant.id, id),
      ),
    );
  if (sameName) {
    const expenses = await db.$count(
      transaction,
      and(eq(transaction.merchantId, sameName.id), isNull(transaction.deletedAt)),
    );
    if (expenses > 0) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: `You already have a merchant named "${name}".`,
      });
    }
    // Left over from expenses you deleted or changed. You can't see it, so it's in the way.
    await db.delete(merchant).where(eq(merchant.id, sameName.id));
  }
  await db.update(merchant).set({ name, normalizedName, domain }).where(eq(merchant.id, id));
}

function withSingleSpaces(name: string) {
  return name.trim().replace(/\s+/g, ' ');
}

function normalize(name: string) {
  return withSingleSpaces(name).toLowerCase();
}
