import { merchantInputSchema } from '@walletwiz/validators';
import { z } from 'zod';

import { listMerchants, listOwnMerchants, updateMerchant } from '../lib/merchants';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const merchantRouter = createTRPCRouter({
  /** To pick from when adding an expense, most recently used first. */
  list: protectedProcedure.query(({ ctx }) => listMerchants(ctx.db, ctx.session.user.id)),

  /** The ones you can change. Leaves out merchants only your partner has used. */
  own: protectedProcedure.query(({ ctx }) => listOwnMerchants(ctx.db, ctx.session.user.id)),

  update: protectedProcedure
    .input(merchantInputSchema.extend({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) => updateMerchant(tx, ctx.session.user.id, input));
    }),
});

/** App builds from before stores became merchants. Remove once the phones have a newer build. */
export const storeRouter = createTRPCRouter({
  list: merchantRouter.list,
});
