import { TRPCError } from '@trpc/server';
import { alias, and, eq, isNull, ne, sql } from '@walletwiz/db';
import {
  household,
  householdMember,
  settlement,
  transaction,
  transactionShare,
  user,
} from '@walletwiz/db/schema';

import type { DatabaseSession } from './database';

export interface Household {
  id: string;
  /** The day they linked. */
  startsOn: string;
  partner: { id: string; name: string };
}

/** The household the user is in now, or null. */
export async function getHousehold(db: DatabaseSession, userId: string): Promise<Household | null> {
  const partner = alias(householdMember, 'partner');
  const [found] = await db
    .select({
      id: household.id,
      startsOn: household.startsOn,
      partner: { id: user.id, name: user.name },
    })
    .from(householdMember)
    .innerJoin(household, eq(household.id, householdMember.householdId))
    .innerJoin(
      partner,
      and(eq(partner.householdId, householdMember.householdId), ne(partner.userId, userId)),
    )
    .innerJoin(user, eq(user.id, partner.userId))
    .where(eq(householdMember.userId, userId));
  return found ?? null;
}

/**
 * Call first in a database transaction that changes shared expenses or payments. The
 * two members then take turns, so the balance one of them acts on can't change halfway.
 */
export async function lockHousehold(
  db: DatabaseSession,
  userId: string,
): Promise<Household | null> {
  const found = await getHousehold(db, userId);
  if (!found) {
    return null;
  }
  await db
    .select({ id: household.id })
    .from(household)
    .where(eq(household.id, found.id))
    .for('update');
  // The partner may have unlinked while we waited for the lock.
  const current = await getHousehold(db, userId);
  return current?.id === found.id ? current : lockHousehold(db, userId);
}

export async function requireHousehold(db: DatabaseSession, userId: string) {
  const found = await lockHousehold(db, userId);
  return found ?? throwNotLinked();
}

export function throwNotLinked(): never {
  throw new TRPCError({ code: 'CONFLICT', message: 'You’re not linked with anyone right now.' });
}

/** What the partner owes the user. Negative if the user owes the partner. */
export async function getBalanceCents(db: DatabaseSession, householdId: string, userId: string) {
  // Your share of what your partner paid is your debt, and the other way around.
  const [expenses] = await db
    .select({
      cents: sql<string | null>`sum(case when ${transactionShare.userId} = ${userId}
        then -${transactionShare.shareCents} else ${transactionShare.shareCents} end)`,
    })
    .from(transaction)
    .innerJoin(
      transactionShare,
      and(
        eq(transactionShare.transactionId, transaction.id),
        ne(transactionShare.userId, transaction.paidBy),
      ),
    )
    .where(and(eq(transaction.householdId, householdId), isNull(transaction.deletedAt)));
  const [payments] = await db
    .select({
      cents: sql<string | null>`sum(case when ${settlement.paidBy} = ${userId}
        then ${settlement.amountCents} else -${settlement.amountCents} end)`,
    })
    .from(settlement)
    .where(eq(settlement.householdId, householdId));
  return Number(expenses?.cents ?? 0) + Number(payments?.cents ?? 0);
}
