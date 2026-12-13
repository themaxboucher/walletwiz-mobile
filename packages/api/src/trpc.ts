import { initTRPC, TRPCError } from '@trpc/server';
import type { Auth } from '@walletwiz/auth';
import { db } from '@walletwiz/db/client';
import superjson from 'superjson';
import { z, ZodError } from 'zod';

import type { ReceiptService } from './receipts/service';

export async function createTRPCContext(opts: {
  headers: Headers;
  auth: Auth;
  receipts: ReceiptService;
  /** Runs work after the response has been sent. */
  runInBackground: (work: () => Promise<void>) => void;
}) {
  const session = await opts.auth.api.getSession({ headers: opts.headers });
  const socialProviders = opts.auth.options.socialProviders ?? {};
  return {
    db,
    session,
    receipts: opts.receipts,
    runInBackground: opts.runInBackground,
    authProviders: { google: !!socialProviders.google, apple: !!socialProviders.apple },
  };
}

export type TRPCContext = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter: ({ shape, error }) => ({
    ...shape,
    data: {
      ...shape.data,
      zodError: error.cause instanceof ZodError ? z.flattenError(error.cause) : null,
    },
  }),
});

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;

export const publicProcedure = t.procedure;

/** Requires a signed-in user; `ctx.session` is non-null inside. */
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session?.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  return next({ ctx: { ...ctx, session: ctx.session } });
});
