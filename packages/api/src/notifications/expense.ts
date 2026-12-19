import { and, eq, isNull } from '@walletwiz/db';
import type { Database } from '@walletwiz/db/client';
import {
  category,
  merchant,
  receipt,
  transaction,
  transactionShare,
  user,
} from '@walletwiz/db/schema';
import { firstName, formatMoney } from '@walletwiz/validators';

import { notifyAboutBudgets } from './budgets';
import { getPushTokens, sendPush } from './push';

/**
 * Call after `changedBy` added or edited an expense. Tells their partner if it's new to
 * them, and warns whoever has a share in it about budgets they've reached.
 */
export async function notifyAboutExpense(
  db: Database,
  {
    id,
    changedBy,
    newToPartner,
  }: {
    id: string;
    changedBy: string;
    /** Why the partner sees it for the first time, if they do. */
    newToPartner: 'added' | 'shared' | null;
  },
) {
  const shares = await db
    .select({
      userId: user.id,
      userName: user.name,
      currency: user.currency,
      shareCents: transactionShare.shareCents,
      category: { id: category.id, name: category.name },
      date: transaction.date,
      totalCents: transaction.totalCents,
      merchantName: merchant.name,
      receiptId: receipt.id,
    })
    .from(transaction)
    .innerJoin(transactionShare, eq(transactionShare.transactionId, transaction.id))
    .innerJoin(user, eq(user.id, transactionShare.userId))
    .innerJoin(category, eq(category.id, transactionShare.categoryId))
    .leftJoin(merchant, eq(merchant.id, transaction.merchantId))
    .leftJoin(receipt, eq(receipt.transactionId, transaction.id))
    .where(and(eq(transaction.id, id), isNull(transaction.deletedAt)));

  const changer = shares.find(({ userId }) => userId === changedBy);
  const partner = shares.find(({ userId }) => userId !== changedBy);
  if (newToPartner && changer && partner) {
    const { currency, totalCents, shareCents, merchantName, receiptId } = partner;
    const place = merchantName ? ` at ${merchantName}` : '';
    await sendPush(db, await getPushTokens(db, partner.userId), {
      title: `${firstName(changer.userName)} ${newToPartner} ${formatMoney(totalCents, currency)}${place}`,
      body: `${partner.category.name} · Your share is ${formatMoney(shareCents, currency)}`,
      url: receiptId ? `/receipt/${receiptId}` : `/expense/${id}`,
    });
  }

  for (const { userId, currency, date, category } of shares) {
    await notifyAboutBudgets(db, { userId, currency, month: date.slice(0, 7), category });
  }
}
