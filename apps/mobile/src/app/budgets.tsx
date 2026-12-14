import { AlertFilled, WalletFilled } from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';

import { CategoryBudgetRow } from '@/components/budget-meter';
import { CategoryBadge } from '@/components/category-badge';
import { LoadingOrError } from '@/components/feedback';
import { ListRow, RowIcon } from '@/components/list-row';
import { Screen, SectionTitle } from '@/components/screen';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { currentMonth } from '@/lib/dates';
import { formatMoney } from '@/lib/format';
import { useTRPC } from '@/lib/trpc';
import { useCurrency } from '@/lib/use-currency';

export default function BudgetsScreen() {
  const currency = useCurrency();
  const trpc = useTRPC();
  const summary = useQuery(trpc.summary.month.queryOptions({ month: currentMonth() }));
  const categories = useQuery(trpc.category.list.queryOptions());

  if (!summary.data || !categories.data) {
    return (
      <Screen hasHeader>
        <LoadingOrError queries={[summary, categories]} />
      </Screen>
    );
  }

  const money = (cents: number) => formatMoney(cents, currency, { trimZeros: true });
  const overallCents = summary.data.budgetCents;
  const budgeted = summary.data.categories.flatMap((category) =>
    category.budgetCents === null ? [] : [{ ...category, budgetCents: category.budgetCents }],
  );
  const budgetedIds = new Set(budgeted.map(({ id }) => id));
  const unbudgeted = categories.data.filter(({ id }) => !budgetedIds.has(id));
  const categoryTotalCents = budgeted.reduce((total, { budgetCents }) => total + budgetCents, 0);
  const editCategory = (categoryId: string) =>
    router.push({ pathname: '/budget-edit', params: { categoryId } });

  return (
    <Screen hasHeader>
      <View className="gap-3">
        <SectionTitle>Everything</SectionTitle>
        <View className="rounded-2xl bg-card">
          <ListRow
            leading={<RowIcon icon={WalletFilled} />}
            label="Monthly budget"
            value={overallCents === null ? 'Not set' : money(overallCents)}
            onPress={() => router.push('/budget-edit')}
          />
        </View>
        {overallCents !== null && categoryTotalCents > overallCents ? (
          <View className="flex-row gap-3 rounded-2xl bg-warning/15 p-4">
            <Icon as={AlertFilled} size={18} className="mt-0.5 text-warning" />
            <Text className="flex-1 text-sm leading-5">
              Your category budgets add up to {money(categoryTotalCents)}, which is{' '}
              {money(categoryTotalCents - overallCents)} more than your monthly budget.
            </Text>
          </View>
        ) : null}
      </View>

      {budgeted.length > 0 ? (
        <View className="gap-3">
          <SectionTitle>Category budgets</SectionTitle>
          <View className="rounded-2xl bg-card py-1">
            {budgeted.map((category) => (
              <CategoryBudgetRow
                key={category.id}
                category={category}
                spentCents={category.spentCents}
                budgetCents={category.budgetCents}
                onPress={() => editCategory(category.id)}
              />
            ))}
          </View>
        </View>
      ) : null}

      {unbudgeted.length > 0 ? (
        <View className="gap-3">
          <SectionTitle>No budget</SectionTitle>
          <View className="rounded-2xl bg-card py-1">
            {unbudgeted.map((category) => (
              <ListRow
                key={category.id}
                leading={<CategoryBadge category={category} size={32} />}
                label={category.name}
                value="Add"
                onPress={() => editCategory(category.id)}
              />
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
