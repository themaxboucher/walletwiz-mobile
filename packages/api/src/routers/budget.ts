import { setBudgetSchema } from '@walletwiz/validators';

import { setBudget } from '../lib/budgets';
import { assertOwnsCategory } from '../lib/categories';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const budgetRouter = createTRPCRouter({
  set: protectedProcedure.input(setBudgetSchema).mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    if (input.categoryId) {
      await assertOwnsCategory(ctx.db, userId, input.categoryId);
    }
    await setBudget(ctx.db, { userId, ...input });
  }),
});
