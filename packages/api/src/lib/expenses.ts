import { TRPCError } from '@trpc/server';
import { alias, and, desc, eq, isNull, ne, type SQL, sql } from '@walletwiz/db';
import {
  category,
  householdMember,
  receipt,
  store,
  transaction,
  transactionShare,
  user,
} from '@walletwiz/db/schema';
import { evenShareCents, type TransactionInput } from '@walletwiz/validators';

import { getOwnCategory } from './categories';
import type { DatabaseSession } from './database';
import { type Household, lockHousehold } from './household';
import { getPartnerCategoryId } from './shared-categories';
import { saveStore } from './stores';

const partnerShare = alias(transactionShare, 'partner_share');

/** Expenses the user has a share in, newest first. */
export function selectExpenses(db: DatabaseSession, userId: string, where?: SQL) {
  return db
    .select({
      id: transaction.id,
      date: transaction.date,
      /** The user's share. */
      amountCents: transactionShare.shareCents,
      totalCents: transaction.totalCents,
      note: transaction.note,
      category: {
        id: category.id,
        name: category.name,
        icon: category.icon,
        color: category.color,
      },
      storeName: store.name,
      receiptId: receipt.id,
      /** Who the expense is split with, or null if it's private. */
      partnerName: user.name,
      paidByYou: sql<boolean>`${transaction.paidBy} = ${userId}`,
      addedByYou: sql<boolean>`${transaction.createdBy} = ${userId}`,
      /** Null if nobody has edited it. */
      editedByYou: sql<boolean | null>`${transaction.updatedBy} = ${userId}`,
      /** False once the two people it's split between have unlinked. */
      canEdit: sql<boolean>`${transaction.householdId} is null or ${householdMember.userId} is not null`,
    })
    .from(transaction)
    .innerJoin(
      transactionShare,
      and(eq(transactionShare.transactionId, transaction.id), eq(transactionShare.userId, userId)),
    )
    .innerJoin(category, eq(category.id, transactionShare.categoryId))
    .leftJoin(partnerShare, isPartnerShare(userId))
    .leftJoin(user, eq(user.id, partnerShare.userId))
    .leftJoin(
      householdMember,
      and(
        eq(householdMember.householdId, transaction.householdId),
        eq(householdMember.userId, userId),
      ),
    )
    .leftJoin(store, eq(store.id, transaction.storeId))
    .leftJoin(receipt, eq(receipt.transactionId, transaction.id))
    .where(and(isNull(transaction.deletedAt), where))
    .orderBy(desc(transaction.date), desc(transaction.createdAt));
}

/** Call inside a database transaction. Returns the new expense's id. */
export async function createExpense(db: DatabaseSession, userId: string, input: TransactionInput) {
  const household = await lockHousehold(db, userId);
  const { shares, ...split } = await splitExpense(db, userId, household, input);
  const [created] = await db
    .insert(transaction)
    .values({ ...(await toColumns(db, userId, input)), ...split, createdBy: userId })
    .returning({ id: transaction.id });
  const { id } = created!;
  await db
    .insert(transactionShare)
    .values(shares.map((share) => ({ ...share, transactionId: id })));
  return id;
}

/** Call inside a database transaction. Returns whether it became shared with the partner. */
export async function updateExpense(
  db: DatabaseSession,
  userId: string,
  id: string,
  input: TransactionInput,
) {
  const household = await lockHousehold(db, userId);
  const current = await lockExpense(db, userId, id, household);
  const { shares, ...split } = await splitExpense(db, userId, household, input, current);
  await db
    .update(transaction)
    .set({ ...(await toColumns(db, userId, input)), ...split, updatedBy: userId })
    .where(eq(transaction.id, id));
  await db.delete(transactionShare).where(eq(transactionShare.transactionId, id));
  await db
    .insert(transactionShare)
    .values(shares.map((share) => ({ ...share, transactionId: id })));
  return current.partnerCategoryId === null && shares.length > 1;
}

/** Call inside a database transaction. */
export async function deleteExpense(db: DatabaseSession, userId: string, id: string) {
  const household = await lockHousehold(db, userId);
  await lockExpense(db, userId, id, household);
  await db
    .update(transaction)
    .set({ deletedAt: new Date(), updatedBy: userId })
    .where(eq(transaction.id, id));
}

export function throwExpenseNotFound(): never {
  throw new TRPCError({ code: 'NOT_FOUND', message: 'That expense no longer exists.' });
}

interface CurrentExpense {
  paidBy: string;
  categoryId: string;
  /** Null if the expense is private. */
  partnerCategoryId: string | null;
}

/** The expense as it is now. Throws if the user can't change it. */
async function lockExpense(
  db: DatabaseSession,
  userId: string,
  id: string,
  household: Household | null,
): Promise<CurrentExpense> {
  const [current] = await db
    .select({
      paidBy: transaction.paidBy,
      householdId: transaction.householdId,
      categoryId: transactionShare.categoryId,
      partnerCategoryId: partnerShare.categoryId,
    })
    .from(transaction)
    .innerJoin(
      transactionShare,
      and(eq(transactionShare.transactionId, transaction.id), eq(transactionShare.userId, userId)),
    )
    .leftJoin(partnerShare, isPartnerShare(userId))
    .where(and(eq(transaction.id, id), isNull(transaction.deletedAt)))
    .for('update', { of: transaction });
  if (!current) {
    throwExpenseNotFound();
  }
  if (current.householdId && current.householdId !== household?.id) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'You’ve unlinked since this was shared, so it can’t be changed anymore.',
    });
  }
  return current;
}

/** Who paid, and how much of the expense counts as each person's. */
async function splitExpense(
  db: DatabaseSession,
  userId: string,
  household: Household | null,
  { amountCents, categoryId, date, split }: TransactionInput,
  current?: CurrentExpense,
) {
  const own = await getOwnCategory(db, userId, categoryId);
  let partnerCategoryId: string | null = null;
  if (categoryId === current?.categoryId) {
    // Sharing a category doesn't touch past expenses, and fixing a typo in one
    // shouldn't either. Only a change of category makes it shared or private.
    partnerCategoryId = current.partnerCategoryId;
  } else if (household && own.sharedId && date >= household.startsOn) {
    partnerCategoryId = await getPartnerCategoryId(db, household.partner.id, own.sharedId);
  }

  const wasPaidByYou = !current || current.paidBy === userId;
  const paidByYou = split?.paidByYou ?? wasPaidByYou;
  if (!household || !partnerCategoryId) {
    if (!wasPaidByYou || !paidByYou) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'Your partner paid for this, so it has to be in a category you share.',
      });
    }
    return {
      paidBy: userId,
      householdId: null,
      shares: [{ userId, categoryId, shareCents: amountCents }],
    };
  }

  const yourShareCents = split?.yourShareCents ?? evenShareCents(amountCents, paidByYou);
  if (yourShareCents > amountCents) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Your share is more than the total.' });
  }
  const partnerId = household.partner.id;
  return {
    paidBy: paidByYou ? userId : partnerId,
    householdId: household.id,
    shares: [
      { userId, categoryId, shareCents: yourShareCents },
      {
        userId: partnerId,
        categoryId: partnerCategoryId,
        shareCents: amountCents - yourShareCents,
      },
    ],
  };
}

async function toColumns(
  db: DatabaseSession,
  userId: string,
  { storeName, date, amountCents, note }: TransactionInput,
) {
  return {
    storeId: await saveStore(db, userId, storeName),
    date,
    totalCents: amountCents,
    note: note || null,
  };
}

function isPartnerShare(userId: string) {
  return and(eq(partnerShare.transactionId, transaction.id), ne(partnerShare.userId, userId));
}
