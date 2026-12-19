import { Pressable, View } from 'react-native';

import { CategoryBadge } from '@/components/category-badge';
import { Text } from '@/components/ui/text';
import type { CategoryLook } from '@/lib/categories';
import { formatMoney } from '@/lib/format';
import { useCurrency } from '@/lib/use-currency';
import { cn } from '@/lib/utils';

const NEARLY_SPENT = 0.8;

function meterColors(used: number) {
  if (used > 1) return { track: 'bg-destructive/15', fill: 'bg-destructive' };
  if (used >= NEARLY_SPENT) return { track: 'bg-warning/15', fill: 'bg-warning' };
  return { track: 'bg-on-track/15', fill: 'bg-on-track' };
}

/** "$79.50 left of $400", or how far over. */
export function budgetStatus(spentCents: number, budgetCents: number, currency: string) {
  const budget = formatMoney(budgetCents, currency, { trimZeros: true });
  const difference = formatMoney(Math.abs(budgetCents - spentCents), currency, { trimZeros: true });
  return spentCents > budgetCents
    ? `${difference} over your ${budget} budget`
    : `${difference} left of ${budget}`;
}

function BudgetMeter({ spentCents, budgetCents }: { spentCents: number; budgetCents: number }) {
  const used = spentCents / budgetCents;
  const { track, fill } = meterColors(used);
  return (
    <View className={cn('h-2 overflow-hidden rounded-full', track)}>
      <View
        className={cn('h-full rounded-full', fill)}
        style={{ width: `${Math.min(used, 1) * 100}%` }}
      />
    </View>
  );
}

/** A category's spending this month, with a meter when it has a budget. */
export function CategoryBudgetRow({
  category,
  spentCents,
  budgetCents,
  onPress,
}: {
  category: CategoryLook & { name: string };
  spentCents: number;
  budgetCents: number | null;
  onPress: () => void;
}) {
  const currency = useCurrency();
  return (
    <Pressable
      role="button"
      className="min-h-[60px] flex-row items-center gap-3 px-4 py-3 active:opacity-60"
      onPress={onPress}
    >
      <CategoryBadge category={category} />
      <View className="flex-1 gap-1.5">
        <View className="flex-row items-center justify-between gap-3">
          <Text numberOfLines={1} className="flex-1 font-medium">
            {category.name}
          </Text>
          <Text className="font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
            {formatMoney(spentCents, currency)}
          </Text>
        </View>
        {budgetCents !== null ? (
          <>
            <BudgetMeter spentCents={spentCents} budgetCents={budgetCents} />
            <Text className="text-sm text-muted-foreground">
              {budgetStatus(spentCents, budgetCents, currency)}
            </Text>
          </>
        ) : null}
      </View>
    </Pressable>
  );
}
