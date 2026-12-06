import { eq } from '@walletwiz/db';
import { user } from '@walletwiz/db/schema';
import { TRPCError } from '@trpc/server';

import { createTRPCRouter, protectedProcedure } from '../trpc';

export const userRouter = createTRPCRouter({
  me: protectedProcedure.query(async ({ ctx }) => {
    const [me] = await ctx.db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        currency: user.currency,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(eq(user.id, ctx.session.user.id))
      .limit(1);

    if (!me) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }
    return me;
  }),
});
