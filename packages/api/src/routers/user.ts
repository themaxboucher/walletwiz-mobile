import { eq } from '@walletwiz/db';
import { pushToken, user } from '@walletwiz/db/schema';
import { TRPCError } from '@trpc/server';
import { setNameSchema } from '@walletwiz/validators';
import { z } from 'zod';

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

  /** Your partner sees the new name too. */
  setName: protectedProcedure.input(setNameSchema).mutation(async ({ ctx, input: { name } }) => {
    await ctx.db.update(user).set({ name }).where(eq(user.id, ctx.session.user.id));
  }),

  /** Sends your notifications to this phone until it signs out. */
  setPushToken: protectedProcedure
    .input(
      z.object({
        token: z
          .string()
          .max(200)
          .regex(/^Expo(nent)?PushToken\[.+\]$/),
      }),
    )
    .mutation(async ({ ctx, input: { token } }) => {
      const sessionId = ctx.session.session.id;
      await ctx.db.transaction(async (tx) => {
        // Someone else may have been signed in on this phone before.
        await tx.delete(pushToken).where(eq(pushToken.token, token));
        await tx
          .insert(pushToken)
          .values({ sessionId, token })
          .onConflictDoUpdate({ target: pushToken.sessionId, set: { token } });
      });
    }),
});
