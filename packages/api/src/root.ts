import { budgetRouter } from './routers/budget';
import { categoryRouter } from './routers/category';
import { groceryRouter } from './routers/grocery';
import { householdRouter } from './routers/household';
import { merchantRouter, storeRouter } from './routers/merchant';
import { receiptRouter } from './routers/receipt';
import { summaryRouter } from './routers/summary';
import { transactionRouter } from './routers/transaction';
import { userRouter } from './routers/user';
import { createTRPCRouter, publicProcedure } from './trpc';

export const appRouter = createTRPCRouter({
  health: publicProcedure.query(() => ({ ok: true, time: new Date() })),
  /** Which social sign-in buttons the app should show. */
  authProviders: publicProcedure.query(({ ctx }) => ctx.authProviders),
  user: userRouter,
  category: categoryRouter,
  merchant: merchantRouter,
  store: storeRouter,
  transaction: transactionRouter,
  receipt: receiptRouter,
  budget: budgetRouter,
  summary: summaryRouter,
  grocery: groceryRouter,
  household: householdRouter,
});

export type AppRouter = typeof appRouter;
