import { and, desc, eq, inArray, sql } from '@walletwiz/db';
import { receipt, receiptItem, transaction, transactionShare } from '@walletwiz/db/schema';
import type { ItemSubCategory, ReceiptItemInput } from '@walletwiz/validators';

import type { DatabaseSession } from '../lib/database';

/** The column with its type. Only validated values are ever stored. */
export const itemSubCategory = sql<ItemSubCategory>`${receiptItem.subCategory}`;

export async function replaceItems(
  db: DatabaseSession,
  receiptId: string,
  items: ReceiptItemInput[],
) {
  await db.delete(receiptItem).where(eq(receiptItem.receiptId, receiptId));
  if (items.length > 0) {
    await db
      .insert(receiptItem)
      .values(items.map((item, position) => ({ ...item, receiptId, position })));
  }
}

/**
 * Names items the way the user or their partner last saved them, going by the
 * printed text. The model words names a little differently each time, which would split one
 * product into several in grocery insights.
 */
export async function reuseSavedNames(
  db: DatabaseSession,
  userId: string,
  items: ReceiptItemInput[],
): Promise<ReceiptItemInput[]> {
  const printed = items.flatMap(({ rawName }) => rawName ?? []);
  const saved = await db
    .select({
      rawName: receiptItem.rawName,
      name: receiptItem.name,
      subCategory: itemSubCategory,
    })
    .from(receiptItem)
    .innerJoin(receipt, eq(receipt.id, receiptItem.receiptId))
    .innerJoin(transaction, eq(transaction.id, receipt.transactionId))
    .innerJoin(
      transactionShare,
      and(eq(transactionShare.transactionId, transaction.id), eq(transactionShare.userId, userId)),
    )
    .where(inArray(receiptItem.rawName, printed))
    .orderBy(desc(transaction.updatedAt));

  return items.map((item) => {
    const latest = saved.find(({ rawName }) => rawName === item.rawName);
    return latest ? { ...item, name: latest.name, subCategory: latest.subCategory } : item;
  });
}
