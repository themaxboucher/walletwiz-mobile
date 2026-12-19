import {
  focusManager,
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { createTRPCClient, httpBatchLink, loggerLink } from '@trpc/client';
import { createTRPCContext } from '@trpc/tanstack-react-query';
import type { AppRouter } from '@walletwiz/api';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';
import superjson from 'superjson';

import { authClient } from './auth-client';
import { getBaseUrl } from './base-url';
import { isApiError } from './errors';
import { haptics } from './haptics';

export const { TRPCProvider, useTRPC } = createTRPCContext<AppRouter>();

export const queryClient: QueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failures, error) => failures < 2 && !isRejectedRequest(error),
    },
  },
  // One expense changes totals, budgets, merchants and lists, so refresh whatever
  // is on screen after any change instead of tracking each query by hand.
  mutationCache: new MutationCache({
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
    onError: () => {
      haptics.error();
    },
  }),
});

/** The server answered with a 4xx; asking again won't help. */
function isRejectedRequest(error: unknown) {
  return isApiError(error) && (error.data?.httpStatus ?? 500) < 500;
}

// Refetch stale data when the app returns to the foreground.
AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));

export const trpcClient = createTRPCClient<AppRouter>({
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
