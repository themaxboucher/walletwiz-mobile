import { BillFilled, GroupFilled, SearchFilled } from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { SectionList, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryBadge } from '@/components/category-badge';
import { Chip, ChipRow } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { LoadingOrError } from '@/components/feedback';
import { MonthSwitcher } from '@/components/month-switcher';
import { ScreenTitle } from '@/components/screen';
import { type Transaction, TransactionRow } from '@/components/transaction-row';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { currentMonth, monthName, relativeDay } from '@/lib/dates';
import { formatMoney } from '@/lib/format';
import { useTRPC } from '@/lib/trpc';
import { useCurrency } from '@/lib/use-currency';
import { useRefreshControl } from '@/lib/use-refresh-control';
import { cn } from '@/lib/utils';

export default function TransactionsScreen() {
  // Month and filters live in the route so Home can open a filtered list.
  const params = useLocalSearchParams<{ month?: string; categoryId?: string; shared?: string }>();
  const month = params.month || currentMonth();
  const categoryId = params.categoryId || undefined;
  const onlyShared = !!params.shared;
  const [search, setSearch] = useState('');

  const insets = useSafeAreaInsets();
  const refreshControl = useRefreshControl();
  const currency = useCurrency();
  const trpc = useTRPC();
  const transactions = useQuery(trpc.transaction.list.queryOptions({ month }));
  const categories = useQuery(trpc.category.list.queryOptions());

  const all = transactions.data ?? [];
  const visible = all.filter(
    (transaction) =>
      (!categoryId || transaction.category.id === categoryId) &&
      (!onlyShared || transaction.partnerName !== null) &&
      matchesSearch(transaction, search),
  );

  // Categories used this month, plus the active filter so it can be switched off.
  const usedCategories = new Map(all.map(({ category }) => [category.id, category]));
  const filtered = categories.data?.find(({ id }) => id === categoryId);
  if (filtered) {
    usedCategories.set(filtered.id, filtered);
  }
  const hasShared = onlyShared || all.some(({ partnerName }) => partnerName !== null);

  return (
    <SectionList
      className="flex-1 bg-background"
      style={{ marginTop: insets.top }}
      contentContainerClassName="px-5 pb-10 pt-4"
      refreshControl={refreshControl}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      stickySectionHeadersEnabled={false}
      sections={groupByDay(visible)}
      keyExtractor={(transaction) => transaction.id}
      ListHeaderComponent={
        <View className="gap-4">
          <ScreenTitle title="Transactions" />
          <MonthSwitcher month={month} />
          <SearchField value={search} onChange={setSearch} />
          {hasShared || usedCategories.size > 0 ? (
            <ChipRow>
              {hasShared ? (
                <Chip
                  label="Shared"
                  selected={onlyShared}
                  leading={<Icon as={GroupFilled} size={16} className="text-muted-foreground" />}
                  onPress={() => router.setParams({ shared: onlyShared ? '' : 'true' })}
                />
              ) : null}
              {[...usedCategories.values()].map((category) => {
                const selected = category.id === categoryId;
                return (
                  <Chip
                    key={category.id}
                    label={category.name}
                    selected={selected}
                    leading={<CategoryBadge category={category} size={24} />}
                    onPress={() => router.setParams({ categoryId: selected ? '' : category.id })}
                  />
                );
              })}
            </ChipRow>
          ) : null}
          {visible.length > 0 ? (
            <Text className="px-1 text-sm text-muted-foreground">
              {visible.length} {visible.length === 1 ? 'expense' : 'expenses'} ·{' '}
              {formatMoney(totalCents(visible), currency)}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <View className="pt-4">
          {!transactions.data ? (
            <LoadingOrError queries={[transactions]} />
          ) : all.length === 0 ? (
            <EmptyState
              icon={BillFilled}
              title={`Nothing logged in ${monthName(month)}`}
              description="Tap + to add an expense."
            />
          ) : (
            <EmptyState
              icon={SearchFilled}
              title="No matches"
              description="Try another search or filter."
            />
          )}
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View className="flex-row justify-between px-1 pb-2 pt-5">
          <Text className="text-sm font-semibold text-muted-foreground">
            {relativeDay(section.date)}
          </Text>
          <Text className="text-sm text-muted-foreground" style={{ fontVariant: ['tabular-nums'] }}>
            {formatMoney(totalCents(section.data), currency)}
          </Text>
        </View>
      )}
      renderItem={({ item, index, section }) => (
        <View
          className={cn(
            'bg-card',
            index === 0 && 'rounded-t-2xl',
            index === section.data.length - 1 && 'rounded-b-2xl',
          )}
        >
          {index > 0 ? <View className="ml-[68px] h-px bg-border" /> : null}
          <TransactionRow transaction={item} />
        </View>
      )}
    />
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <View className="h-11 flex-row items-center gap-2.5 rounded-2xl bg-card px-4">
      <Icon as={SearchFilled} size={18} className="text-muted-foreground" />
      <TextInput
        className="h-full flex-1 font-sans text-base leading-5 text-foreground selection:text-primary placeholder:text-muted-foreground"
        value={value}
        onChangeText={onChange}
        placeholder="Search merchant, category or note"
        accessibilityLabel="Search transactions"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
    </View>
  );
}

function matchesSearch({ merchantName, category, note }: Transaction, search: string) {
  const text = [merchantName, category.name, note].join(' ').toLowerCase();
  return text.includes(search.trim().toLowerCase());
}

/** One section per day. Expects transactions already sorted by date. */
function groupByDay(transactions: Transaction[]) {
  const days: { date: string; data: Transaction[] }[] = [];
  for (const transaction of transactions) {
    const current = days.at(-1);
    if (current?.date === transaction.date) {
      current.data.push(transaction);
    } else {
      days.push({ date: transaction.date, data: [transaction] });
    }
  }
  return days;
}

function totalCents(transactions: Transaction[]) {
  return transactions.reduce((total, { amountCents }) => total + amountCents, 0);
}
