import { and, desc, eq, exists, isNull } from '@walletwiz/db';
import { store, transaction } from '@walletwiz/db/schema';

import { createTRPCRouter, protectedProcedure } from '../trpc';

export const storeRouter = createTRPCRouter({
  /** Stores with at least one expense, most recently used first. */
  list: protectedProcedure.query(({ ctx }) =>
    ctx.db
      .select({ id: store.id, name: store.name, lastCategoryId: store.lastCategoryId })
      .from(store)
      .where(
        and(
          eq(store.userId, ctx.session.user.id),
          exists(
            ctx.db
              .select({ id: transaction.id })
              .from(transaction)
              .where(and(eq(transaction.storeId, store.id), isNull(transaction.deletedAt))),
          ),
        ),
      )
      .orderBy(desc(store.lastUsedAt))
      .limit(100),
  ),
});
