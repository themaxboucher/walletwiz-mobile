import { useQuery } from '@tanstack/react-query';

import { LoadingOrError } from '@/components/feedback';
import { InvitePartner } from '@/components/household/invite-partner';
import { LinkedHousehold } from '@/components/household/linked-household';
import { Screen } from '@/components/screen';
import { useTRPC } from '@/lib/trpc';

export default function HouseholdScreen() {
  const trpc = useTRPC();
  const household = useQuery(trpc.household.current.queryOptions());

  return (
    <Screen hasHeader>
      {household.data ? (
        <LinkedHousehold household={household.data} />
      ) : household.data === null ? (
        <InvitePartner />
      ) : (
        <LoadingOrError queries={[household]} />
      )}
    </Screen>
  );
}
