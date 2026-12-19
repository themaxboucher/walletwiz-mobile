import { eq } from '@walletwiz/db';
import type { Database } from '@walletwiz/db/client';
import { receipt } from '@walletwiz/db/schema';

import { getPushTokens, sendPush } from './push';

/** Tells you that a receipt you scanned has been read, or couldn't be. */
export async function notifyAboutReceipt(db: Database, id: string) {
  const [found] = await db
    .select({
      userId: receipt.userId,
      status: receipt.status,
      merchantName: receipt.merchantName,
    })
    .from(receipt)
    .where(eq(receipt.id, id));
  // You may have discarded it or filled it in yourself in the meantime.
  if (found?.status !== 'needs_review' && found?.status !== 'failed') {
    return;
  }

  const text =
    found.status === 'failed'
      ? {
          title: 'We couldn’t read your receipt',
          body: 'Fill it in yourself, or have it read again.',
        }
      : {
          title: 'Your receipt is ready',
          body: found.merchantName
            ? `Check the one from ${found.merchantName} and save it.`
            : 'Check it and save it.',
        };
  await sendPush(db, await getPushTokens(db, found.userId), {
    ...text,
    url: `/receipt/${id}`,
    // Home and the receipt's own screen already show it.
    hideWhileOpen: true,
  });
}
