import { and, desc, eq, gt, inArray } from '@walletwiz/db';
import {
  category,
  receipt,
  receiptItem,
  transaction,
  transactionShare,
} from '@walletwiz/db/schema';
import { type ItemSubCategory, monthSchema } from '@walletwiz/validators';
import { z } from 'zod';

import { selectExpenses } from '../lib/expenses';
import { isInMonth } from '../lib/months';
import { itemSubCategory } from '../receipts/items';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const groceryRouter = createTRPCRouter({
  /**
   * A month's grocery trips by store and, from their receipts, what was bought.
   * Amounts are your share, also for the items of a shared receipt.
   */
  month: protectedProcedure
    .input(z.object({ month: monthSchema }))
    .query(async ({ ctx, input: { month } }) => {
      const trips = await selectExpenses(
        ctx.db,
        ctx.session.user.id,
        and(eq(category.isGroceries, true), gt(transactionShare.shareCents, 0), isInMonth(month)),
      );
      const lines = await ctx.db
        .select({
          receiptId: receiptItem.receiptId,
          name: receiptItem.name,
          subCategory: itemSubCategory,
          totalCents: receiptItem.totalCents,
        })
        .from(receiptItem)
        .innerJoin(receipt, eq(receipt.id, receiptItem.receiptId))
        .innerJoin(transaction, eq(transaction.id, receipt.transactionId))
        .where(
          inArray(
            receiptItem.receiptId,
            trips.flatMap(({ receiptId }) => receiptId ?? []),
          ),
        )
        .orderBy(desc(transaction.date), desc(transaction.createdAt));

      const yourPart = new Map(
        trips.map(({ receiptId, amountCents, totalCents }) => [
          receiptId,
          amountCents / totalCents,
        ]),
      );
      const items = groupItems(
        lines.map((line) => ({ ...line, yourPart: yourPart.get(line.receiptId) ?? 1 })),
      );
      return {
        categoryId: trips[0]?.category.id ?? null,
        spentCents: trips.reduce((total, { amountCents }) => total + amountCents, 0),
        tripCount: trips.length,
        hasSharedTrips: trips.some(({ partnerName }) => partnerName !== null),
        stores: groupByStore(trips),
        /** Trips that have items. The rest were added by hand. */
        itemizedTripCount: new Set(lines.map(({ receiptId }) => receiptId)).size,
        // Item prices are before tax, fees and discounts on the whole receipt.
        subCategories: groupBySubCategory(items),
        items,
      };
    }),
});

interface Line {
  receiptId: string;
  name: string;
  subCategory: ItemSubCategory;
  totalCents: number;
  /** Your share of the receipt, from 0 to 1. */
  yourPart: number;
}

interface Item {
  name: string;
  subCategory: ItemSubCategory;
  spentCents: number;
  tripCount: number;
}

/** Lines with the same name are one item, shown as on its latest receipt. */
function groupItems(newestFirst: Line[]): Item[] {
  const groups = new Map<string, Line[]>();
  for (const line of newestFirst) {
    const key = line.name.toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), line]);
  }
  return [...groups.values()]
    .map((lines) => ({
      name: lines[0]!.name,
      subCategory: lines[0]!.subCategory,
      spentCents: Math.round(
        lines.reduce((total, { totalCents, yourPart }) => total + totalCents * yourPart, 0),
      ),
      // Returns have a negative price and aren't another purchase.
      tripCount: new Set(
        lines.filter(({ totalCents }) => totalCents >= 0).map(({ receiptId }) => receiptId),
      ).size,
    }))
    .sort(bySpending);
}

function groupBySubCategory(items: Item[]) {
  const spent = new Map<ItemSubCategory, number>();
  for (const { subCategory, spentCents } of items) {
    spent.set(subCategory, (spent.get(subCategory) ?? 0) + spentCents);
  }
  return [...spent].map(([name, spentCents]) => ({ name, spentCents })).sort(bySpending);
}

interface Store {
  domain: string | null;
  spentCents: number;
  tripCount: number;
}

/** A grocery trip's merchant is a store. */
function groupByStore(
  trips: { merchantName: string | null; merchantDomain: string | null; amountCents: number }[],
) {
  const stores = new Map<string | null, Store>();
  for (const { merchantName, merchantDomain, amountCents } of trips) {
    const store = stores.get(merchantName) ?? { domain: null, spentCents: 0, tripCount: 0 };
    stores.set(merchantName, {
      domain: store.domain ?? merchantDomain,
      spentCents: store.spentCents + amountCents,
      tripCount: store.tripCount + 1,
    });
  }
  return [...stores].map(([name, totals]) => ({ name, ...totals })).sort(bySpending);
}

function bySpending(a: { spentCents: number }, b: { spentCents: number }) {
  return b.spentCents - a.spentCents;
}
