import { BasketFilled, DownFilled, ScanFilled, UpFilled } from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { BigAmount } from '@/components/big-amount';
import { EmptyState } from '@/components/empty-state';
import { LoadingOrError } from '@/components/feedback';
import { RowDivider, RowIcon, ShowMoreRow } from '@/components/list-row';
import { MerchantLogo } from '@/components/merchant-logo';
import { MonthSwitcher } from '@/components/month-switcher';
import { Screen, ScreenTitle, SectionHeader, SectionTitle } from '@/components/screen';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { currentMonth, monthName } from '@/lib/dates';
import { formatMoney } from '@/lib/format';
import { subCategoryIcon } from '@/lib/item-sub-categories';
import { useTRPC } from '@/lib/trpc';
import { useCurrency } from '@/lib/use-currency';

type Groceries = RouterOutputs['grocery']['month'];

// Rows shown before "Show more".
const TOP_SUB_CATEGORIES = 6;
const TOP_ITEMS = 8;

export default function GroceriesScreen() {
  const params = useLocalSearchParams<{ month?: string }>();
  const month = params.month || currentMonth();
  const trpc = useTRPC();
  const groceries = useQuery(trpc.grocery.month.queryOptions({ month }));

  return (
    <Screen>
      <ScreenTitle title="Groceries" />
      <MonthSwitcher month={month} />
      {!groceries.data ? (
        <LoadingOrError queries={[groceries]} />
      ) : groceries.data.tripCount === 0 ? (
        <EmptyState
          icon={BasketFilled}
          title={`No groceries in ${monthName(month)}`}
          description="Scan a grocery receipt to see what you buy and where."
        />
      ) : (
        // The key closes opened lists when the month changes.
        <GroceryMonth key={month} month={month} groceries={groceries.data} />
      )}
    </Screen>
  );
}

function GroceryMonth({ month, groceries }: { month: string; groceries: Groceries }) {
  return (
    <>
      <TotalCard month={month} groceries={groceries} />
      {groceries.items.length > 0 ? (
        <>
          <SubCategoriesSection groceries={groceries} />
          <TopItemsSection items={groceries.items} />
        </>
      ) : (
        <EmptyState
          icon={ScanFilled}
          title="See what you’re buying"
          description="Scan your grocery receipts and their items show up here. Tap +, then Scan."
        />
      )}
      <StoresSection month={month} groceries={groceries} />
    </>
  );
}

function TotalCard({ month, groceries }: { month: string; groceries: Groceries }) {
  const currency = useCurrency();
  const { spentCents, tripCount, hasSharedTrips } = groceries;
  const average = formatMoney(Math.round(spentCents / tripCount), currency);
  return (
    <View className="gap-1 rounded-3xl bg-card p-5 shadow-sm shadow-black/5">
      <Text className="font-medium text-muted-foreground">{`Spent in ${monthName(month)}`}</Text>
      <BigAmount cents={spentCents} />
      <Text className="font-medium">
        {tripCount === 1 ? '1 trip' : `${tripCount} trips, ${average} on average`}
      </Text>
      {hasSharedTrips ? (
        <Text className="text-sm text-muted-foreground">Only your share of shared trips</Text>
      ) : null}
    </View>
  );
}

/** Spending by kind of item. Tapping a kind lists its items. */
function SubCategoriesSection({ groceries }: { groceries: Groceries }) {
  const { subCategories, items, itemizedTripCount, tripCount } = groceries;
  const [openName, setOpenName] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? subCategories : subCategories.slice(0, TOP_SUB_CATEGORIES);
  const hiddenCount = subCategories.length - shown.length;

  return (
    <View className="gap-3">
      <SectionTitle>What you bought</SectionTitle>
      <View className="rounded-2xl bg-card py-1">
        {shown.map(({ name, spentCents }) => {
          const isOpen = name === openName;
          return (
            <Fragment key={name}>
              <Pressable
                role="button"
                accessibilityState={{ expanded: isOpen }}
                className="active:opacity-60"
                onPress={() => setOpenName(isOpen ? null : name)}
              >
                <BarRow
                  leading={<RowIcon icon={subCategoryIcon(name)} />}
                  label={name}
                  cents={spentCents}
                  highestCents={subCategories[0]!.spentCents}
                  trailing={
                    <Icon
                      as={isOpen ? UpFilled : DownFilled}
                      size={16}
                      className="text-muted-foreground"
                    />
                  }
                />
              </Pressable>
              {isOpen ? (
                <View className="gap-2.5 pb-3 pl-14 pr-11 pt-1">
                  {items
                    .filter(({ subCategory }) => subCategory === name)
                    .map((item) => (
                      <OpenedItem key={item.name} item={item} />
                    ))}
                </View>
              ) : null}
            </Fragment>
          );
        })}
        {hiddenCount > 0 ? (
          <ShowMoreRow count={hiddenCount} onPress={() => setShowAll(true)} />
        ) : null}
      </View>
      <Text className="px-1 text-sm text-muted-foreground">
        {itemizedTripCount === tripCount
          ? 'Prices are before tax.'
          : `From the ${itemizedTripCount} of ${tripCount} trips you scanned. Prices are before tax.`}
      </Text>
    </View>
  );
}

function OpenedItem({ item }: { item: Groceries['items'][number] }) {
  const currency = useCurrency();
  return (
    <View className="flex-row justify-between gap-3">
      <Text numberOfLines={2} className="flex-1 text-sm">
        {item.name}
      </Text>
      <Text className="text-sm text-muted-foreground" style={{ fontVariant: ['tabular-nums'] }}>
        {formatMoney(item.spentCents, currency)}
      </Text>
    </View>
  );
}

function TopItemsSection({ items }: { items: Groceries['items'] }) {
  const currency = useCurrency();
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? items : items.slice(0, TOP_ITEMS);
  const hiddenCount = items.length - shown.length;

  return (
    <View className="gap-3">
      <SectionTitle>Top items</SectionTitle>
      <View className="rounded-2xl bg-card">
        {shown.map(({ name, subCategory, spentCents, tripCount }, index) => (
          <Fragment key={name}>
            {index > 0 ? <RowDivider /> : null}
            <View className="min-h-[56px] flex-row items-center gap-3 px-4 py-2.5">
              <RowIcon icon={subCategoryIcon(subCategory)} />
              <View className="flex-1">
                <Text numberOfLines={2} className="font-medium">
                  {name}
                </Text>
                {tripCount > 1 ? (
                  <Text className="text-sm text-muted-foreground">{`Bought on ${tripCount} trips`}</Text>
                ) : null}
              </View>
              <Text className="font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
                {formatMoney(spentCents, currency)}
              </Text>
            </View>
          </Fragment>
        ))}
        {hiddenCount > 0 ? (
          <ShowMoreRow count={hiddenCount} onPress={() => setShowAll(true)} />
        ) : null}
      </View>
    </View>
  );
}

function StoresSection({ month, groceries }: { month: string; groceries: Groceries }) {
  const { stores, categoryId } = groceries;
  return (
    <View className="gap-3">
      <SectionHeader
        title="Stores"
        action="See trips"
        onAction={() =>
          router.navigate({ pathname: '/transactions', params: { month, categoryId, shared: '' } })
        }
      />
      <View className="rounded-2xl bg-card py-1">
        {stores.map(({ name, domain, spentCents, tripCount }) => (
          <BarRow
            key={name}
            leading={<MerchantLogo domain={domain} size={32} />}
            label={name ?? 'No store'}
            detail={tripCount === 1 ? '1 trip' : `${tripCount} trips`}
            cents={spentCents}
            highestCents={stores[0]!.spentCents}
          />
        ))}
      </View>
    </View>
  );
}

/** An amount with a bar that compares it to the highest one in the list. */
function BarRow({
  leading,
  label,
  detail,
  cents,
  highestCents,
  trailing,
}: {
  leading?: ReactNode;
  label: string;
  detail?: string;
  cents: number;
  highestCents: number;
  trailing?: ReactNode;
}) {
  const currency = useCurrency();
  return (
    <View className="min-h-[56px] flex-row items-center gap-3 px-4 py-2.5">
      {leading}
      <View className="flex-1 gap-1.5">
        <View className="flex-row items-baseline gap-2">
          <Text numberOfLines={1} className="shrink font-medium">
            {label}
          </Text>
          {detail ? <Text className="text-sm text-muted-foreground">{detail}</Text> : null}
          <Text className="ml-auto font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
            {formatMoney(cents, currency)}
          </Text>
        </View>
        {/* Returns can bring a total to zero or below, which has no bar. */}
        {cents > 0 ? (
          <View
            className="h-2 min-w-2 rounded-full bg-primary"
            style={{ width: `${(cents / highestCents) * 100}%` }}
          />
        ) : null}
      </View>
      {trailing}
    </View>
  );
}
