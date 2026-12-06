import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTRPCClient, httpBatchLink, loggerLink } from '@trpc/client';
import { createTRPCContext } from '@trpc/tanstack-react-query';
import type { AppRouter } from '@walletwiz/api';
import type { ReactNode } from 'react';
import superjson from 'superjson';

import { authClient } from './auth-client';
import { getBaseUrl } from './base-url';

export const { TRPCProvider, useTRPC } = createTRPCContext<AppRouter>();

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000 },
  },
});

const trpcClient = createTRPCClient<AppRouter>({
  links: [
    loggerLink({
      enabled: (op) => __DEV__ && op.direction === 'down' && op.result instanceof Error,
    }),
    httpBatchLink({
      url: `${getBaseUrl()}/api/trpc`,
      transformer: superjson,
      async headers() {
        // The session cookie lives in SecureStore; send it explicitly.
        const cookie = await authClient.getCookie();
        return cookie ? { Cookie: cookie } : {};
      },
      fetch(url, options) {
        return fetch(url, { ...options, credentials: 'omit' });
      },
    }),
  ],
});

export function ApiProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
    </QueryClientProvider>
  );
}
