import { listStores } from '../lib/stores';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const storeRouter = createTRPCRouter({
  list: protectedProcedure.query(({ ctx }) => listStores(ctx.db, ctx.session.user.id)),
});
