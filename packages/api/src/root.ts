import { userRouter } from './routers/user';
import { createTRPCRouter, publicProcedure } from './trpc';

export const appRouter = createTRPCRouter({
  health: publicProcedure.query(() => ({ ok: true, time: new Date() })),
  /** Which social sign-in buttons the app should show. */
  authProviders: publicProcedure.query(({ ctx }) => ctx.authProviders),
  user: userRouter,
});

export type AppRouter = typeof appRouter;
