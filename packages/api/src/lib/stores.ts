import { and, desc, eq, isNull } from '@walletwiz/db';
import { store, transaction, transactionShare } from '@walletwiz/db/schema';

import type { DatabaseSession } from './database';

/** Stores of expenses the user has a share in, most recently used first. */
export function listStores(db: DatabaseSession, userId: string) {
  const latest = db
    .selectDistinctOn([store.normalizedName], {
      id: store.id,
      name: store.name,
      lastCategoryId: transactionShare.categoryId,
      usedAt: transaction.createdAt,
    })
    .from(transactionShare)
    .innerJoin(transaction, eq(transaction.id, transactionShare.transactionId))
    .innerJoin(store, eq(store.id, transaction.storeId))
    .where(and(eq(transactionShare.userId, userId), isNull(transaction.deletedAt)))
    .orderBy(store.normalizedName, desc(transaction.createdAt))
    .as('latest');
  return db
    .select({ id: latest.id, name: latest.name, lastCategoryId: latest.lastCategoryId })
    .from(latest)
    .orderBy(desc(latest.usedAt))
    .limit(100);
}

/** Finds or creates the user's store with this name. Returns its id. */
export async function saveStore(db: DatabaseSession, userId: string, storeName: string) {
  const name = storeName.replace(/\s+/g, ' ');
  if (!name) {
    return null;
  }
  const [saved] = await db
    .insert(store)
    .values({ name, userId, normalizedName: name.toLowerCase() })
    .onConflictDoUpdate({ target: [store.userId, store.normalizedName], set: { name } })
    .returning({ id: store.id });
  return saved!.id;
}
