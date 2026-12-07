import { createReceiptService, type ReceiptStorage } from '@walletwiz/api';
import { after } from 'next/server';

import { env } from '~/env';

import { blobStorage } from './blob-storage';
import { diskStorage } from './disk-storage';

export const receipts = createReceiptService({
  storage: chooseStorage(),
  openRouter: env.OPENROUTER_API_KEY
    ? { apiKey: env.OPENROUTER_API_KEY, model: env.OPENROUTER_MODEL }
    : undefined,
  runInBackground: after,
});

function chooseStorage(): ReceiptStorage {
  if (env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID) {
    return blobStorage;
  }
  if (env.VERCEL) {
    // Files written on Vercel disappear, so fail the deploy instead of losing photos.
    throw new Error('Connect a private Vercel Blob store to this project to store receipt photos.');
  }
  return diskStorage;
}
