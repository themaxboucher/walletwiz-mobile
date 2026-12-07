import { z } from 'zod';

import { auth } from '~/auth';
import { receipts } from '~/receipts';

const paramsSchema = z.object({ id: z.uuid(), page: z.coerce.number().int().min(0) });

/** One photo of a receipt, for the person who scanned it. */
export async function GET(
  request: Request,
  { params }: RouteContext<'/api/receipts/[id]/pages/[page]'>,
) {
  const session = await auth.api.getSession({ headers: request.headers });
  const parsed = paramsSchema.safeParse(await params);
  const photo =
    session && parsed.success
      ? await receipts.getPhoto(session.user.id, parsed.data.id, parsed.data.page)
      : null;
  if (!photo) {
    return new Response('Not found', { status: 404 });
  }
  return new Response(Buffer.from(photo), {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
      // Photos never change. Only the phone may keep a copy.
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
}
