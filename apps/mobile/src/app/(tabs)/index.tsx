import { BillFilled, WarningFilled } from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { View } from 'react-native';

import { BalanceCard } from '@/components/balance-card';
import { budgetStatus, CategoryBudgetRow } from '@/components/budget-meter';
import { EmptyState } from '@/components/empty-state';
import { LoadingOrError } from '@/components/feedback';
import { ShowMoreRow } from '@/components/list-row';
import { PendingReceipts } from '@/components/pending-receipts';
import { Screen, SectionHeader } from '@/components/screen';
import { SpendingChart } from '@/components/spending-chart';
import { TransactionRow } from '@/components/transaction-row';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { currentMonth, daysInMonth, monthName, relativeDay, shortDate } from '@/lib/dates';
import { firstName, formatMoney, greeting, initials } from '@/lib/format';
import { useTRPC } from '@/lib/trpc';
import { useCurrency } from '@/lib/use-currency';

type Summary = RouterOutputs['summary']['month'];

/** Categories shown before "Show more". */
const TOP_CATEGORIES = 6;

export default function HomeScreen() {
  const month = currentMonth();
  const trpc = useTRPC();
  const me = useQuery(trpc.user.me.queryOptions());
  const summary = useQuery(trpc.summary.month.queryOptions({ month }));
  const recent = useQuery(trpc.transaction.recent.queryOptions());
  const household = useQuery(trpc.household.current.queryOptions());

  return (
    <Screen>
      <View className="flex-row items-center justify-between">
        <View className="gap-0.5">
          <Text className="text-muted-foreground">{greeting()}</Text>
          <Text className="text-2xl font-bold tracking-tight">
            {firstName(me.data?.name ?? '') || ' '}
          </Text>
        </View>
        <View className="size-11 items-center justify-center rounded-full bg-accent">
          <Text className="font-semibold text-accent-foreground">
            {me.data ? initials(me.data.name) : ''}
          </Text>
        </View>
      </View>

      {/* Outside the loaded part below, because queued receipts also show offline. */}
      <PendingReceipts />

      {summary.data && recent.data ? (
        <>
          <SpendingCard month={month} summary={summary.data} />
          {household.data ? (
            <BalanceCard household={household.data} onPress={() => router.push('/household')} />
          ) : null}
          {summary.data.categories.length > 0 ? (
            <CategoriesSection month={month} categories={summary.data.categories} />
          ) : null}
          <RecentSection transactions={recent.data} />
        </>
      ) : (
        <LoadingOrError queries={[summary, recent]} />
      )}
    </Screen>
  );
}

function SpendingCard({ month, summary }: { month: string; summary: Summary }) {
  const currency = useCurrency();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const { spentCents, budgetCents } = summary;
  const dayOfMonth = new Date().getDate();
  const totals = runningTotals(summary.spentByDate, month, dayOfMonth);

  return (
    <View className="gap-4 rounded-3xl bg-card p-5 shadow-sm shadow-black/5">
      <View className="gap-1">
        <Text className="font-medium text-muted-foreground">
          {selectedDay
            ? `Spent by ${shortDate(dateInMonth(month, selectedDay))}`
            : `Spent in ${monthName(month)}`}
        </Text>
        <Text numberOfLines={1} adjustsFontSizeToFit className="text-5xl font-bold tracking-tight">
          {formatMoney(selectedDay ? (totals[selectedDay - 1] ?? 0) : spentCents, currency)}
        </Text>
        {budgetCents !== null ? (
          <BudgetLine
            spentCents={spentCents}
            budgetCents={budgetCents}
            daysLeft={daysInMonth(month) - dayOfMonth + 1}
          />
        ) : null}
      </View>

      {spentCents > 0 || budgetCents !== null ? (
        <SpendingChart
          month={month}
          totals={totals}
          budgetCents={budgetCents}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
        />
      ) : null}

      {budgetCents === null ? (
        <Button
          variant="secondary"
          className="h-11 rounded-xl"
          onPress={() => router.push('/budget-edit')}
        >
          <Text className="font-semibold">Set a monthly budget</Text>
        </Button>
      ) : null}
    </View>
  );
}

function BudgetLine({
  spentCents,
  budgetCents,
  daysLeft,
}: {
  spentCents: number;
  budgetCents: number;
  daysLeft: number;
}) {
  const currency = useCurrency();
  const status = budgetStatus(spentCents, budgetCents, currency);

  if (spentCents > budgetCents) {
    return (
      <View className="flex-row items-center gap-1.5">
        <Icon as={WarningFilled} size={16} className="text-destructive" />
        <Text className="font-medium text-destructive">{status}</Text>
      </View>
    );
  }
  const perDayCents = Math.floor((budgetCents - spentCents) / daysLeft);
  return (
    <View>
      <Text className="font-medium">{status}</Text>
      <Text className="text-sm text-muted-foreground">
        {daysLeft === 1
          ? 'Last day of the month'
          : `About ${formatMoney(perDayCents, currency)} a day for ${daysLeft} days`}
      </Text>
    </View>
  );
}

function CategoriesSection({
  month,
  categories,
}: {
  month: string;
  categories: Summary['categories'];
}) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? categories : categories.slice(0, TOP_CATEGORIES);
  const hiddenCount = categories.length - shown.length;

  return (
    <View className="gap-3">
      <SectionHeader title="Categories" action="Budgets" onAction={() => router.push('/budgets')} />
      <View className="rounded-2xl bg-card py-1">
        {shown.map((category) => (
          <CategoryBudgetRow
            key={category.id}
            category={category}
            spentCents={category.spentCents}
            budgetCents={category.budgetCents}
            onPress={() =>
              router.navigate({
                pathname: '/transactions',
                params: { month, categoryId: category.id },
              })
            }
          />
        ))}
        {hiddenCount > 0 ? (
          <ShowMoreRow count={hiddenCount} onPress={() => setShowAll(true)} />
        ) : null}
      </View>
    </View>
  );
}

function RecentSection({ transactions }: { transactions: RouterOutputs['transaction']['recent'] }) {
  return (
    <View className="gap-3">
      <SectionHeader
        title="Recent transactions"
        action="See all"
        onAction={() =>
          router.navigate({
            pathname: '/transactions',
            params: { month: currentMonth(), categoryId: '' },
          })
        }
      />
      {transactions.length > 0 ? (
        <View className="rounded-2xl bg-card">
          {transactions.map((transaction, index) => (
            <Fragment key={transaction.id}>
              {index > 0 ? <View className="ml-[68px] h-px bg-border" /> : null}
              <TransactionRow transaction={transaction} detail={relativeDay(transaction.date)} />
            </Fragment>
          ))}
        </View>
      ) : (
        <EmptyState
          icon={BillFilled}
          title="No transactions yet"
          description="Tap + to log your first expense."
        />
      )}
    </View>
  );
}

function dateInMonth(month: string, day: number) {
  return `${month}-${String(day).padStart(2, '0')}`;
}

/** Total spent by the end of each day, from the 1st to `lastDay`. */
function runningTotals(spentByDate: Record<string, number>, month: string, lastDay: number) {
  let total = 0;
  return Array.from({ length: lastDay }, (_, index) => {
    total += spentByDate[dateInMonth(month, index + 1)] ?? 0;
    return total;
  });
}
