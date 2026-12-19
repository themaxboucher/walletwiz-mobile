import { BillFilled, EditFilled, GroupFilled } from '@mingcute/react-native/core-filled';
import type { RouterOutputs } from '@walletwiz/api';
import { router } from 'expo-router';
import { View } from 'react-native';

import { CategoryBadge } from '@/components/category-badge';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/format';
import { useCurrency } from '@/lib/use-currency';

export type Transaction = RouterOutputs['transaction']['list'][number];

export function TransactionRow({
  transaction,
  detail,
}: {
  transaction: Transaction;
  /** Text below the title, e.g. the day. */
  detail?: string;
}) {
  const currency = useCurrency();
  const { id, receiptId, category, storeName, note, amountCents, totalCents, partnerName } =
    transaction;

  return (
    <Pressable
      role="button"
      className="min-h-[64px] flex-row items-center gap-3 px-4 py-2.5 active:opacity-60"
      onPress={() =>
        router.push(
          receiptId
            ? { pathname: '/receipt/[id]', params: { id: receiptId } }
            : { pathname: '/expense/[id]', params: { id } },
        )
      }
    >
      <CategoryBadge
        category={category}
        // Without a store, the category is the title, so VoiceOver already reads it.
        accessibilityLabel={storeName ? category.name : undefined}
      />
      <View className="flex-1">
        <View className="flex-row items-center gap-1.5">
          <Text numberOfLines={1} className="shrink font-medium">
            {storeName ?? category.name}
          </Text>
          {receiptId ? (
            <Icon
              as={BillFilled}
              size={14}
              accessibilityLabel="Has a receipt"
              className="text-muted-foreground"
            />
          ) : null}
          {note ? (
            <Icon
              as={EditFilled}
              size={14}
              accessibilityLabel="Has a note"
              className="text-muted-foreground"
            />
          ) : null}
          {partnerName ? (
            <Icon
              as={GroupFilled}
              size={14}
              accessibilityLabel={`Shared with ${partnerName}`}
              className="text-muted-foreground"
            />
          ) : null}
        </View>
        {detail ? (
          <Text numberOfLines={1} className="text-sm text-muted-foreground">
            {detail}
          </Text>
        ) : null}
      </View>
      <View className="items-end">
        <Text className="font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
          {formatMoney(amountCents, currency)}
        </Text>
        {partnerName ? (
          <Text className="text-sm text-muted-foreground" style={{ fontVariant: ['tabular-nums'] }}>
            {`of ${formatMoney(totalCents, currency)}`}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
