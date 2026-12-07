import { MAX_RECEIPT_BYTES, MAX_RECEIPT_PAGES } from '@walletwiz/validators';
import { z } from 'zod';

import { auth } from '~/auth';
import { receipts } from '~/receipts';

// Reading the receipt continues after the response.
export const maxDuration = 300;

const uploadSchema = z.object({
  id: z.uuid(),
  pages: z.array(z.instanceof(File)).min(1).max(MAX_RECEIPT_PAGES),
});

/** Takes a receipt's photos as form data: `id`, then one `pages` file per photo. */
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return reject(401, 'Sign in to scan receipts.');
  }

  const form = await request.formData().catch(() => null);
  const upload = uploadSchema.safeParse({ id: form?.get('id'), pages: form?.getAll('pages') });
  if (!upload.success) {
    return reject(400, 'Those photos can’t be used. Try taking them again.');
  }
  const { id, pages } = upload.data;
  if (pages.reduce((total, page) => total + page.size, 0) > MAX_RECEIPT_BYTES) {
    return reject(413, 'Those photos are too large. Try fewer pages.');
  }
  const photos = await Promise.all(
    pages.map(async (page) => new Uint8Array(await page.arrayBuffer())),
  );
  if (!photos.every(isJpeg)) {
    return reject(400, 'Those photos can’t be used. Try taking them again.');
  }

  await receipts.upload(session.user.id, id, photos);
  return Response.json({ id }, { status: 202 });
}

function isJpeg(bytes: Uint8Array) {
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function reject(status: number, message: string) {
  return Response.json({ message }, { status });
}
