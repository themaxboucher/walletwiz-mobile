import type { RouterOutputs } from '@walletwiz/api';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { CategoryBadge } from '@/components/category-badge';
import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/format';
import { useCurrency } from '@/lib/use-currency';

export type Transaction = RouterOutputs['transaction']['list'][number];

export function TransactionRow({
  transaction,
  detail,
}: {
  transaction: Transaction;
  /** Extra text after the category, e.g. the day. */
  detail?: string;
}) {
  const currency = useCurrency();
  const { category, storeName, note, amountCents } = transaction;
  // Without a store, the category is the title, so don't repeat it below.
  const details = [storeName ? category.name : null, detail, note].filter(Boolean).join(' · ');

  return (
    <Pressable
      role="button"
      className="min-h-[64px] flex-row items-center gap-3 px-4 py-2.5 active:opacity-60"
      onPress={() => router.push({ pathname: '/expense/[id]', params: { id: transaction.id } })}
    >
      <CategoryBadge category={category} />
      <View className="flex-1">
        <Text numberOfLines={1} className="font-medium">
          {storeName ?? category.name}
        </Text>
        {details ? (
          <Text numberOfLines={1} className="text-sm text-muted-foreground">
            {details}
          </Text>
        ) : null}
      </View>
      <Text className="font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
        {formatMoney(amountCents, currency)}
      </Text>
    </Pressable>
  );
}
