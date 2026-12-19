import {
  BankCardFilled,
  Calendar2Filled,
  EditFilled,
  StoreFilled,
} from '@mingcute/react-native/core-filled';
import type { RouterOutputs } from '@walletwiz/api';
import { ScrollView, View } from 'react-native';

import { BigAmount } from '@/components/big-amount';
import { CategoryBadge } from '@/components/category-badge';
import { ListRow, RowDivider, RowIcon } from '@/components/list-row';
import { MerchantLogo } from '@/components/merchant-logo';
import { SectionTitle } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { fullDate } from '@/lib/dates';
import { firstName, formatMoney } from '@/lib/format';
import { useCurrency } from '@/lib/use-currency';

/** An expense shared with someone you've unlinked from. It can't be changed anymore. */
export function PastExpense({
  expense,
  items = [],
}: {
  expense: RouterOutputs['transaction']['byId'];
  items?: RouterOutputs['receipt']['byId']['items'];
}) {
  const currency = useCurrency();
  const partner = firstName(expense.partnerName ?? '');
  return (
    <ScrollView contentContainerClassName="gap-5 px-5 pb-6 pt-6">
      <View className="items-center gap-1">
        <BigAmount cents={expense.amountCents} size="6xl" align="center" />
        <Text className="text-muted-foreground">
          {`Your share of ${formatMoney(expense.totalCents, currency)}`}
        </Text>
      </View>

      <View className="rounded-2xl bg-card">
        <ListRow
          leading={<CategoryBadge category={expense.category} size={28} />}
          label={expense.category.name}
        />
        {expense.merchantName ? (
          <>
            <RowDivider />
            <ListRow
              leading={
                <MerchantLogo
                  domain={expense.merchantDomain}
                  size={28}
                  fallback={<RowIcon icon={StoreFilled} />}
                />
              }
              label={expense.merchantName}
            />
          </>
        ) : null}
        <RowDivider />
        <ListRow leading={<RowIcon icon={Calendar2Filled} />} label={fullDate(expense.date)} />
        <RowDivider />
        <ListRow
          leading={<RowIcon icon={BankCardFilled} />}
          label={expense.paidByYou ? 'You paid' : `${partner} paid`}
        />
        {expense.note ? (
          <>
            <RowDivider />
            <ListRow leading={<RowIcon icon={EditFilled} />} label={expense.note} />
          </>
        ) : null}
      </View>

      {items.length > 0 ? (
        <View className="gap-3">
          <SectionTitle>Items</SectionTitle>
          <View className="gap-3 rounded-2xl bg-card p-4">
            {items.map(({ name, totalCents }, index) => (
              <View key={index} className="flex-row justify-between gap-3">
                <Text className="flex-1">{name}</Text>
                <Text style={{ fontVariant: ['tabular-nums'] }}>
                  {formatMoney(totalCents, currency)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <Text className="text-center text-sm leading-5 text-muted-foreground">
        {`You shared this with ${partner} before you unlinked, so it can’t be changed.`}
      </Text>
    </ScrollView>
  );
}
