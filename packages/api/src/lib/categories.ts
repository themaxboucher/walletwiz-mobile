import { TRPCError } from '@trpc/server';
import { and, eq } from '@walletwiz/db';
import type { Database } from '@walletwiz/db/client';
import { category } from '@walletwiz/db/schema';

/** Throws unless the category exists and belongs to the user. */
export async function assertOwnsCategory(
  db: Pick<Database, 'select'>,
  userId: string,
  categoryId: string,
) {
  const [owned] = await db
    .select({ id: category.id })
    .from(category)
    .where(and(eq(category.id, categoryId), eq(category.userId, userId)))
    .limit(1);
  if (!owned) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'That category no longer exists.' });
  }
}
