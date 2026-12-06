import { and, desc, eq, lte } from '@walletwiz/db';
import type { Database } from '@walletwiz/db/client';
import { budget } from '@walletwiz/db/schema';

import { firstDay } from './months';

/** Budgets in force for a month: the latest row at or before it for each scope. */
export async function getBudgets(db: Database, userId: string, month: string) {
  const rows = await db
    .selectDistinctOn([budget.categoryId], {
      categoryId: budget.categoryId,
      amountCents: budget.amountCents,
    })
    .from(budget)
    .where(and(eq(budget.userId, userId), lte(budget.effectiveFrom, firstDay(month))))
    .orderBy(budget.categoryId, desc(budget.effectiveFrom));

  const byCategory = new Map<string, number>();
  let overallCents: number | null = null;
  for (const { categoryId, amountCents } of rows) {
    if (categoryId === null) {
      overallCents = amountCents;
    } else if (amountCents !== null) {
      byCategory.set(categoryId, amountCents);
    }
  }
  return { overallCents, byCategory };
}

/** Sets a budget from `month` on; a null amount removes it from `month` on. */
export async function setBudget(
  db: Pick<Database, 'insert'>,
  input: { userId: string; categoryId: string | null; month: string; amountCents: number | null },
) {
  const { userId, categoryId, month, amountCents } = input;
  await db
    .insert(budget)
    .values({ userId, categoryId, amountCents, effectiveFrom: firstDay(month) })
    .onConflictDoUpdate({
      target: [budget.userId, budget.categoryId, budget.effectiveFrom],
      set: { amountCents, updatedAt: new Date() },
    });
}
