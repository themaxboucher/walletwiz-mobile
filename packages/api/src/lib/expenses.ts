import { TRPCError } from '@trpc/server';
import { and, desc, eq, isNull, type SQL } from '@walletwiz/db';
import type { Database } from '@walletwiz/db/client';
import { category, receipt, store, transaction, transactionShare } from '@walletwiz/db/schema';
import type { TransactionInput } from '@walletwiz/validators';

import { assertOwnsCategory } from './categories';

/** The database, or a transaction on it. */
export type DatabaseSession = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

/** Expenses the user has a share in, newest first. */
export function selectExpenses(db: DatabaseSession, userId: string, where?: SQL) {
  return db
    .select({
      id: transaction.id,
      date: transaction.date,
      amountCents: transactionShare.shareCents,
      note: transaction.note,
      category: {
        id: category.id,
        name: category.name,
        icon: category.icon,
        color: category.color,
      },
      storeName: store.name,
      receiptId: receipt.id,
    })
    .from(transaction)
    .innerJoin(
      transactionShare,
      and(eq(transactionShare.transactionId, transaction.id), eq(transactionShare.userId, userId)),
    )
    .innerJoin(category, eq(category.id, transaction.categoryId))
    .leftJoin(store, eq(store.id, transaction.storeId))
    .leftJoin(receipt, eq(receipt.transactionId, transaction.id))
    .where(and(isNull(transaction.deletedAt), where))
    .orderBy(desc(transaction.date), desc(transaction.createdAt));
}

/** Call inside a database transaction. Returns the new expense's id. */
export async function createExpense(db: DatabaseSession, userId: string, input: TransactionInput) {
  await assertOwnsCategory(db, userId, input.categoryId);
  const [created] = await db
    .insert(transaction)
    .values({
      paidBy: userId,
      categoryId: input.categoryId,
      storeId: await saveStore(db, userId, input),
      date: input.date,
      totalCents: input.amountCents,
      note: input.note || null,
    })
    .returning({ id: transaction.id });
  const { id } = created!;
  await db
    .insert(transactionShare)
    .values({ transactionId: id, userId, shareCents: input.amountCents });
  return id;
}

/** Call inside a database transaction. */
export async function updateExpense(
  db: DatabaseSession,
  userId: string,
  id: string,
  input: TransactionInput,
) {
  await assertOwnsCategory(db, userId, input.categoryId);
  const updated = await db
    .update(transaction)
    .set({
      categoryId: input.categoryId,
      storeId: await saveStore(db, userId, input),
      date: input.date,
      totalCents: input.amountCents,
      note: input.note || null,
    })
    .where(isOwnExpense(userId, id))
    .returning({ id: transaction.id });
  if (updated.length === 0) {
    throwExpenseNotFound();
  }
  await db
    .update(transactionShare)
    .set({ shareCents: input.amountCents })
    .where(and(eq(transactionShare.transactionId, id), eq(transactionShare.userId, userId)));
}

export function isOwnExpense(userId: string, id: string) {
  return and(eq(transaction.id, id), eq(transaction.paidBy, userId), isNull(transaction.deletedAt));
}

export function throwExpenseNotFound(): never {
  throw new TRPCError({ code: 'NOT_FOUND', message: 'That expense no longer exists.' });
}

/** Finds or creates the store and remembers its category for next time. */
async function saveStore(
  db: DatabaseSession,
  userId: string,
  { storeName, categoryId }: TransactionInput,
) {
  const name = storeName.replace(/\s+/g, ' ');
  if (!name) {
    return null;
  }
  const latest = { name, lastCategoryId: categoryId, lastUsedAt: new Date() };
  const [saved] = await db
    .insert(store)
    .values({ ...latest, userId, normalizedName: name.toLowerCase() })
    .onConflictDoUpdate({ target: [store.userId, store.normalizedName], set: latest })
    .returning({ id: store.id });
  return saved!.id;
}
