import { useQuery } from '@tanstack/react-query';
import { ReceiptText } from 'lucide-react-native';
import { View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { Screen, SectionTitle } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { formatMoney, greeting, initials } from '@/lib/format';
import { useTRPC } from '@/lib/trpc';

export default function HomeScreen() {
  const trpc = useTRPC();
  const me = useQuery(trpc.user.me.queryOptions());

  const firstName = me.data?.name.split(' ')[0] ?? '';
  const currency = me.data?.currency ?? 'CAD';
  const month = new Date().toLocaleString('en-CA', { month: 'long' });

  return (
    <Screen>
      <View className="flex-row items-center justify-between">
        <View className="gap-0.5">
          <Text className="text-muted-foreground">{greeting()}</Text>
          <Text className="text-2xl font-bold tracking-tight">{firstName || ' '}</Text>
        </View>
        <View className="size-11 items-center justify-center rounded-full bg-accent">
          <Text className="font-semibold text-accent-foreground">
            {me.data ? initials(me.data.name) : ''}
          </Text>
        </View>
      </View>

      <View className="gap-4 rounded-3xl bg-card p-5 shadow-sm shadow-black/5">
        <Text className="font-medium text-muted-foreground">Spent in {month}</Text>
        <Text className="text-5xl font-bold tracking-tight">{formatMoney(0, currency)}</Text>
        <View className="h-2.5 overflow-hidden rounded-full bg-muted">
          <View className="h-full w-0 rounded-full bg-primary" />
        </View>
        <Text className="text-sm text-muted-foreground">
          Set a monthly budget to see what you have left.
        </Text>
      </View>

      <View className="gap-3">
        <SectionTitle>Recent transactions</SectionTitle>
        <EmptyState
          icon={ReceiptText}
          title="No transactions yet"
          description="Expenses you log and receipts you scan will show up here."
        />
      </View>
    </Screen>
  );
}
