import { useQuery } from '@tanstack/react-query';

import { useTRPC } from './trpc';

/** The signed-in user's currency code. */
export function useCurrency(): string {
  const trpc = useTRPC();
  const me = useQuery(trpc.user.me.queryOptions());
  return me.data?.currency ?? 'CAD';
}
