import { and, desc, eq, isNull, lt, or } from '@walletwiz/db';
import { db } from '@walletwiz/db/client';
import { category, receipt, receiptItem, store } from '@walletwiz/db/schema';
import type { ReceiptItemInput } from '@walletwiz/validators';

import type { DatabaseSession } from '../lib/expenses';
import {
  type OpenRouterConfig,
  READ_TIMEOUT_MS,
  type ReceiptReading,
  readReceipt,
} from './read-receipt';

/** Where receipt photos (JPEGs) are kept. */
export interface ReceiptStorage {
  put(key: string, photo: Uint8Array): Promise<void>;
  get(key: string): Promise<Uint8Array>;
  delete(keys: string[]): Promise<void>;
}

export interface ReceiptServiceConfig {
  storage: ReceiptStorage;
  /** Without it, photos are stored but receipts have to be filled in by hand. */
  openRouter?: OpenRouterConfig;
  /** Runs work after the response has been sent. */
  runInBackground: (work: () => Promise<void>) => void;
}

export type ReceiptService = ReturnType<typeof createReceiptService>;

/** The parts of receipts that need photo storage or the model. */
export function createReceiptService({
  storage,
  openRouter,
  runInBackground,
}: ReceiptServiceConfig) {
  /** Stores the photos and starts reading them. Safe to repeat with the same id. */
  async function upload(userId: string, id: string, photos: Uint8Array[]) {
    const pageKeys = photos.map((_, page) => `receipts/${userId}/${id}/${page}.jpg`);
    const [existing] = await db
      .select({ id: receipt.id })
      .from(receipt)
      .where(eq(receipt.id, id))
      .limit(1);
    if (existing) {
      return;
    }
    await Promise.all(photos.map((photo, page) => storage.put(pageKeys[page]!, photo)));
    const created = await db
      .insert(receipt)
      .values({ id, userId, pageKeys, status: 'processing' })
      .onConflictDoNothing()
      .returning({ id: receipt.id });
    if (created.length > 0) {
      runInBackground(() => read(id));
    }
  }

  /** Reads a failed receipt again. */
  async function retry(userId: string, id: string) {
    const restarted = await db
      .update(receipt)
      .set({ status: 'processing', processingStartedAt: new Date(), failureMessage: null })
      .where(
        and(
          eq(receipt.id, id),
          eq(receipt.userId, userId),
          or(
            eq(receipt.status, 'failed'),
            and(eq(receipt.status, 'processing'), lt(receipt.processingStartedAt, stuckBefore())),
          ),
        ),
      )
      .returning({ id: receipt.id });
    if (restarted.length > 0) {
      runInBackground(() => read(id));
    }
  }

  /** Deletes a receipt that hasn't been saved as an expense. */
  async function discard(userId: string, id: string) {
    const [deleted] = await db
      .delete(receipt)
      .where(and(eq(receipt.id, id), eq(receipt.userId, userId), isNull(receipt.transactionId)))
      .returning({ pageKeys: receipt.pageKeys });
    if (deleted) {
      await storage.delete(deleted.pageKeys);
    }
  }

  async function getPhoto(userId: string, id: string, page: number) {
    const [found] = await db
      .select({ pageKeys: receipt.pageKeys })
      .from(receipt)
      .where(and(eq(receipt.id, id), eq(receipt.userId, userId)))
      .limit(1);
    const key = found?.pageKeys[page];
    return key ? storage.get(key) : null;
  }

  async function read(id: string) {
    try {
      if (!openRouter) {
        console.warn('Receipts are not being read: OPENROUTER_API_KEY is not set.');
        await fail(id, 'Receipt reading isn’t set up on the server yet.');
        return;
      }
      const [found] = await db
        .select({ userId: receipt.userId, pageKeys: receipt.pageKeys })
        .from(receipt)
        .where(eq(receipt.id, id));
      if (!found) {
        return; // Discarded in the meantime.
      }
      const [photos, categories, stores] = await Promise.all([
        Promise.all(found.pageKeys.map((key) => storage.get(key))),
        db
          .select({ id: category.id, name: category.name })
          .from(category)
          .where(and(eq(category.userId, found.userId), isNull(category.archivedAt))),
        db
          .select({ name: store.name })
          .from(store)
          .where(eq(store.userId, found.userId))
          .orderBy(desc(store.lastUsedAt))
          .limit(100),
      ]);
      const { model, rawOutput, reading } = await readReceipt(openRouter, {
        photos,
        categoryNames: categories.map(({ name }) => name),
        knownStores: stores.map(({ name }) => name),
      });
      if (!reading) {
        await fail(id, 'This doesn’t look like a receipt.', { model, rawOutput });
        return;
      }
      const suggested = categories.find(({ name }) => name === reading.categoryName);
      await saveReading(id, reading, {
        model,
        rawOutput,
        suggestedCategoryId: suggested?.id ?? null,
      });
    } catch (error) {
      console.error(`Reading receipt ${id} failed:`, error);
      await fail(id, 'We couldn’t read this receipt.');
    }
  }

  return { upload, retry, discard, getPhoto };
}

/** Reading runs inside a request, so a server restart can leave a receipt hanging. */
export function isStuck({
  status,
  processingStartedAt,
}: Pick<typeof receipt.$inferSelect, 'status' | 'processingStartedAt'>) {
  return status === 'processing' && processingStartedAt < stuckBefore();
}

function stuckBefore() {
  return new Date(Date.now() - READ_TIMEOUT_MS - 60_000);
}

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

// Both only touch receipts still being read, so a late answer can't overwrite
// one the user has since filled in by hand.
const isStillReading = (id: string) => and(eq(receipt.id, id), eq(receipt.status, 'processing'));

async function saveReading(
  id: string,
  { items, categoryName: _categoryName, ...amounts }: ReceiptReading,
  source: { model: string; rawOutput: string; suggestedCategoryId: string | null },
) {
  await db.transaction(async (tx) => {
    const updated = await tx
      .update(receipt)
      .set({ ...amounts, ...source, status: 'needs_review' })
      .where(isStillReading(id))
      .returning({ id: receipt.id });
    if (updated.length > 0) {
      await replaceItems(tx, id, items);
    }
  });
}

async function fail(
  id: string,
  failureMessage: string,
  source?: { model: string; rawOutput: string },
) {
  await db
    .update(receipt)
    .set({ ...source, status: 'failed', failureMessage })
    .where(isStillReading(id));
}
