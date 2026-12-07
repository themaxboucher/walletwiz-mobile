import type { inferRouterInputs, inferRouterOutputs } from '@trpc/server';

import type { AppRouter } from './root';

export { createReceiptService, type ReceiptStorage } from './receipts/service';
export { appRouter, type AppRouter } from './root';
export { createTRPCContext, createCallerFactory } from './trpc';

export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;
