import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter, createTRPCContext } from '@walletwiz/api';
import { after } from 'next/server';

import { auth } from '~/auth';
import { receipts } from '~/receipts';

// Reading a receipt again and sending notifications continue after the response.
export const maxDuration = 300;

function handler(req: Request) {
  return fetchRequestHandler({
    endpoint: '/api/trpc',
    router: appRouter,
    req,
    createContext: () =>
      createTRPCContext({ headers: req.headers, auth, receipts, runInBackground: after }),
    onError({ error, path }) {
      if (error.code === 'INTERNAL_SERVER_ERROR') {
        console.error(`tRPC error on ${path ?? '<no-path>'}:`, error);
      }
    },
  });
}

export { handler as GET, handler as POST };
