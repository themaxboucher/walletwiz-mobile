import type { ReceiptStorage } from '@walletwiz/api';
import { del, get, put } from '@vercel/blob';

/** A private Vercel Blob store. The SDK finds its credentials in the environment. */
export const blobStorage: ReceiptStorage = {
  async put(key, photo) {
    await put(key, Buffer.from(photo), {
      access: 'private',
      contentType: 'image/jpeg',
      // The phone sends the same photos again if it missed the first answer.
      allowOverwrite: true,
    });
  },
  async get(key) {
    const result = await get(key, { access: 'private' });
    if (!result?.stream) {
      throw new Error(`Receipt photo not found: ${key}`);
    }
    return new Uint8Array(await new Response(result.stream).arrayBuffer());
  },
  async delete(keys) {
    await del(keys);
  },
};
