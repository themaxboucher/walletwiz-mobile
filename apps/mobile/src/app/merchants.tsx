import { StoreFilled } from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { LoadingOrError } from '@/components/feedback';
import { ListRow } from '@/components/list-row';
import { MerchantLogo } from '@/components/merchant-logo';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { useTRPC } from '@/lib/trpc';

export default function MerchantsScreen() {
  const trpc = useTRPC();
  const merchants = useQuery(trpc.merchant.own.queryOptions());

  return (
    <Screen hasHeader>
      {!merchants.data ? (
        <LoadingOrError queries={[merchants]} />
      ) : merchants.data.length === 0 ? (
        <EmptyState
          icon={StoreFilled}
          title="No merchants yet"
          description="Shops, gyms and subscriptions show up here once you add them to an expense."
        />
      ) : (
        <>
          <Text className="px-1 leading-5 text-muted-foreground">
            Changing a name or logo changes it on all your expenses.
          </Text>
          <View className="rounded-2xl bg-card py-1">
            {merchants.data.map(({ id, name, domain, expenseCount }) => (
              <ListRow
                key={id}
                leading={<MerchantLogo domain={domain} size={32} />}
                label={name}
                value={expenseCount === 1 ? '1 expense' : `${expenseCount} expenses`}
                onPress={() => router.push({ pathname: '/merchant-edit', params: { id } })}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
