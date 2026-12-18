import { randomInt } from 'node:crypto';

import { TRPCError } from '@trpc/server';
import { and, desc, eq, gt, inArray, isNull, sql } from '@walletwiz/db';
import {
  category,
  household,
  householdInvite,
  householdMember,
  settlement,
  user,
} from '@walletwiz/db/schema';
import {
  INVITE_CODE_ALPHABET,
  INVITE_CODE_LENGTH,
  joinHouseholdSchema,
  settleUpSchema,
} from '@walletwiz/validators';
import { z } from 'zod';

import { addDefaultCategoriesIfNew, getOwnCategory } from '../lib/categories';
import type { DatabaseSession } from '../lib/database';
import { getBalanceCents, getHousehold, requireHousehold } from '../lib/household';
import { createTRPCRouter, protectedProcedure } from '../trpc';

const INVITE_DAYS = 7;

export const householdRouter = createTRPCRouter({
  /** Who you're linked with and who owes whom. Null if you're not linked. */
  current: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    const found = await getHousehold(ctx.db, userId);
    if (!found) {
      return null;
    }
    return {
      partnerName: found.partner.name,
      startsOn: found.startsOn,
      /** What your partner owes you. Negative if you owe them. */
      balanceCents: await getBalanceCents(ctx.db, found.id, userId),
    };
  }),

  /** Your invite code, if it can still be used. */
  invite: protectedProcedure.query(async ({ ctx }) => {
    const [found] = await ctx.db
      .select({ code: householdInvite.code, expiresAt: householdInvite.expiresAt })
      .from(householdInvite)
      .where(
        and(
          eq(householdInvite.userId, ctx.session.user.id),
          gt(householdInvite.expiresAt, new Date()),
        ),
      );
    return found ?? null;
  }),

  /** Makes a new code. The previous one stops working. */
  createInvite: protectedProcedure.mutation(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    if (await getHousehold(ctx.db, userId)) {
      throw new TRPCError({ code: 'CONFLICT', message: 'You’re already linked with someone.' });
    }
    const invite = {
      code: Array.from(
        { length: INVITE_CODE_LENGTH },
        () => INVITE_CODE_ALPHABET[randomInt(INVITE_CODE_ALPHABET.length)],
      ).join(''),
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    };
    await ctx.db
      .insert(householdInvite)
      .values({ ...invite, userId })
      .onConflictDoUpdate({ target: householdInvite.userId, set: invite });
    return invite;
  }),

  /** Links you with the person who made the code. Groceries start out shared for both. */
  join: protectedProcedure.input(joinHouseholdSchema).mutation(({ ctx, input: { code, today } }) =>
    ctx.db.transaction(async (tx) => {
      const userId = ctx.session.user.id;
      const [invite] = await tx
        .delete(householdInvite)
        .where(and(eq(householdInvite.code, code), gt(householdInvite.expiresAt, new Date())))
        .returning({ userId: householdInvite.userId });
      if (!invite) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'That code doesn’t work. Check it, or ask your partner for a new one.',
        });
      }
      if (invite.userId === userId) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'That’s your own code. Your partner has to enter it on their phone.',
        });
      }
      const [you, partner] = await Promise.all([
        getPerson(tx, userId),
        getPerson(tx, invite.userId),
      ]);
      if (you.currency !== partner.currency) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `You use ${you.currency} and ${partner.name} uses ${partner.currency}. You need the same currency to link.`,
        });
      }

      const [created] = await tx
        .insert(household)
        .values({ startsOn: today })
        .returning({ id: household.id });
      const members = await tx
        .insert(householdMember)
        .values(
          [userId, invite.userId].sort().map((id) => ({ userId: id, householdId: created!.id })),
        )
        .onConflictDoNothing()
        .returning({ userId: householdMember.userId });
      if (members.length < 2) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'One of you is already linked with someone.',
        });
      }
      await tx.delete(householdInvite).where(eq(householdInvite.userId, userId));

      await addDefaultCategoriesIfNew(tx, you.id);
      await addDefaultCategoriesIfNew(tx, partner.id);
      await tx
        .update(category)
        .set({ startsShared: true })
        .where(
          and(
            inArray(category.userId, [you.id, partner.id]),
            eq(category.isGroceries, true),
            isNull(category.archivedAt),
          ),
        );
    }),
  ),

  /** Whether the expenses you add in a category start out shared. Only changes yours. */
  setShared: protectedProcedure
    .input(z.object({ categoryId: z.uuid(), shared: z.boolean() }))
    .mutation(({ ctx, input: { categoryId, shared } }) =>
      ctx.db.transaction(async (tx) => {
        const userId = ctx.session.user.id;
        await requireHousehold(tx, userId);
        await getOwnCategory(tx, userId, categoryId);
        await tx.update(category).set({ startsShared: shared }).where(eq(category.id, categoryId));
      }),
    ),

  /** Paybacks between you and your partner, newest first. */
  payments: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    const found = await getHousehold(ctx.db, userId);
    if (!found) {
      return [];
    }
    return ctx.db
      .select({
        id: settlement.id,
        paidByYou: sql<boolean>`${settlement.paidBy} = ${userId}`,
        amountCents: settlement.amountCents,
        date: settlement.date,
      })
      .from(settlement)
      .where(eq(settlement.householdId, found.id))
      .orderBy(desc(settlement.date), desc(settlement.createdAt));
  }),

  /** Records that one of you paid the other back, in full or in part. */
  settleUp: protectedProcedure.input(settleUpSchema).mutation(({ ctx, input }) =>
    ctx.db.transaction(async (tx) => {
      const userId = ctx.session.user.id;
      const { id, partner } = await requireHousehold(tx, userId);
      const balanceCents = await getBalanceCents(tx, id, userId);
      const owedCents = input.paidByYou ? -balanceCents : balanceCents;
      // Also stops both people from recording the same payback.
      if (input.amountCents > owedCents) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'That’s more than what’s owed now. Check the balance and try again.',
        });
      }
      await tx.insert(settlement).values({
        householdId: id,
        paidBy: input.paidByYou ? userId : partner.id,
        amountCents: input.amountCents,
        date: input.date,
      });
    }),
  ),

  deletePayment: protectedProcedure.input(z.object({ id: z.uuid() })).mutation(({ ctx, input }) =>
    ctx.db.transaction(async (tx) => {
      const { id: householdId } = await requireHousehold(tx, ctx.session.user.id);
      const deleted = await tx
        .delete(settlement)
        .where(and(eq(settlement.id, input.id), eq(settlement.householdId, householdId)))
        .returning({ id: settlement.id });
      if (deleted.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'That payment no longer exists.' });
      }
    }),
  ),

  /** Ends the household for both people. Each keeps their share of past expenses. */
  unlink: protectedProcedure.mutation(({ ctx }) =>
    ctx.db.transaction(async (tx) => {
      const userId = ctx.session.user.id;
      const { id, partner } = await requireHousehold(tx, userId);
      if ((await getBalanceCents(tx, id, userId)) !== 0) {
        throw new TRPCError({ code: 'CONFLICT', message: 'Settle up before you unlink.' });
      }
      await tx
        .update(category)
        .set({ startsShared: false })
        .where(inArray(category.userId, [userId, partner.id]));
      await tx.delete(householdMember).where(eq(householdMember.householdId, id));
    }),
  ),
});

async function getPerson(db: DatabaseSession, id: string) {
  const [found] = await db
    .select({ id: user.id, name: user.name, currency: user.currency })
    .from(user)
    .where(eq(user.id, id));
  return found!;
}
