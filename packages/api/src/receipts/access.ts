import { and, eq, inArray, isNull, or } from '@walletwiz/db';
import { receipt, transactionShare } from '@walletwiz/db/schema';

import type { DatabaseSession } from '../lib/database';

/** Before it's saved, a receipt is yours alone. Then it goes with its expense. */
export function isVisibleReceipt(db: DatabaseSession, userId: string, id: string) {
  const expensesWithShare = db
    .select({ id: transactionShare.transactionId })
    .from(transactionShare)
    .where(eq(transactionShare.userId, userId));
  return and(
    eq(receipt.id, id),
    or(
      and(isNull(receipt.transactionId), eq(receipt.userId, userId)),
      inArray(receipt.transactionId, expensesWithShare),
    ),
  );
}
