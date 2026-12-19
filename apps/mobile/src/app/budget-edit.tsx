import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { CategoryBadge } from '@/components/category-badge';
import { ErrorBox, LoadingOrError } from '@/components/feedback';
import { ModalScreen } from '@/components/modal-screen';
import { AmountInput } from '@/components/money-input';
import { PrimaryButton } from '@/components/primary-button';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { CategoryLook } from '@/lib/categories';
import { currentMonth, monthName } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { haptics } from '@/lib/haptics';
import { askForNotifications } from '@/lib/notifications';
import { useTRPC } from '@/lib/trpc';

/** Edits one category's budget, or the overall monthly budget without `categoryId`. */
export default function EditBudgetScreen() {
  const { categoryId } = useLocalSearchParams<{ categoryId?: string }>();
  const trpc = useTRPC();
  const summary = useQuery(trpc.summary.month.queryOptions({ month: currentMonth() }));
  const categories = useQuery(trpc.category.list.queryOptions());

  if (!summary.data || !categories.data) {
    return (
      <ModalScreen title="Budget">
        <LoadingOrError queries={[summary, categories]} />
      </ModalScreen>
    );
  }

  if (!categoryId) {
    return (
      <ModalScreen title="Monthly budget">
        <BudgetForm categoryId={null} currentCents={summary.data.budgetCents} />
      </ModalScreen>
    );
  }

  const category = categories.data.find(({ id }) => id === categoryId);
  const budgeted = summary.data.categories.find(({ id }) => id === categoryId);
  return (
    <ModalScreen title={category ? `${category.name} budget` : 'Budget'}>
      <BudgetForm
        categoryId={categoryId}
        category={category}
        currentCents={budgeted?.budgetCents ?? null}
      />
    </ModalScreen>
  );
}

function BudgetForm({
  categoryId,
  category,
  currentCents,
}: {
  categoryId: string | null;
  category?: CategoryLook;
  currentCents: number | null;
}) {
  const month = currentMonth();
  const trpc = useTRPC();
  const [amountCents, setAmountCents] = useState(currentCents ?? 0);
  // Opened on an existing budget. Kept from the start, because the value
  // refreshes while the sheet is closing.
  const [hadBudget] = useState(currentCents !== null);
  const setBudget = useMutation(
    trpc.budget.set.mutationOptions({
      onSuccess: (_, { amountCents }) => {
        router.back();
        if (amountCents === null) {
          haptics.tap();
        } else {
          haptics.success();
          askForNotifications(); // To hear when the budget is almost used up.
        }
      },
    }),
  );

  const saving = setBudget.isPending || setBudget.isSuccess;

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center gap-4 px-5 pb-6 pt-3"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        {category ? <CategoryBadge category={category} size={56} /> : null}
        <AmountInput
          cents={amountCents}
          label="Budget"
          // A new budget starts with its amount. An existing one already has it.
          autoFocus={!hadBudget}
          onChange={setAmountCents}
        />
        <Text className="text-center text-muted-foreground">
          Applies to {monthName(month)} and the months after.{'\n'}Earlier months don’t change.
        </Text>
        {hadBudget ? (
          <Button
            variant="ghost"
            silent
            disabled={saving}
            onPress={() => setBudget.mutate({ categoryId, month, amountCents: null })}
          >
            <Text className="font-semibold text-destructive">Remove budget</Text>
          </Button>
        ) : null}
      </ScrollView>
      <View className="gap-3 px-5 pt-3">
        {setBudget.error ? <ErrorBox message={errorMessage(setBudget.error)} /> : null}
        <PrimaryButton
          label={amountCents > 0 ? 'Save' : 'Enter an amount'}
          loading={saving}
          disabled={amountCents <= 0}
          silent
          onPress={() => setBudget.mutate({ categoryId, month, amountCents })}
        />
      </View>
    </View>
  );
}
