import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { ExpenseForm } from '@/components/expense-form';
import { ErrorBox, LoadingOrError } from '@/components/feedback';
import { LastChange } from '@/components/last-change';
import { ModalScreen } from '@/components/modal-screen';
import { PastExpense } from '@/components/past-expense';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { confirmRemoval } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { haptics } from '@/lib/haptics';
import { useTRPC } from '@/lib/trpc';

export default function EditExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trpc = useTRPC();

  const update = useMutation(
    trpc.transaction.update.mutationOptions({
      onSuccess: () => {
        haptics.success();
        router.back();
      },
    }),
  );
  const remove = useMutation(
    trpc.transaction.delete.mutationOptions({
      onSuccess: () => {
        haptics.tap();
        router.back();
      },
    }),
  );
  const isRemoving = remove.isPending || remove.isSuccess;

  const expense = useQuery(
    // Once it's deleted, don't ask the server for it again.
    trpc.transaction.byId.queryOptions({ id }, { enabled: !isRemoving }),
  );

  function confirmRemove() {
    confirmRemoval({
      title: 'Delete this expense?',
      action: 'Delete',
      onConfirm: () => remove.mutate({ id }),
    });
  }

  if (expense.data && !expense.data.canEdit) {
    return (
      <ModalScreen title="Expense" closeLabel="Close">
        <PastExpense expense={expense.data} />
      </ModalScreen>
    );
  }
  return (
    <ModalScreen title="Edit expense">
      {expense.data ? (
        <ExpenseForm
          expense={expense.data}
          saving={update.isPending || update.isSuccess}
          error={update.error}
          onSave={(input) => update.mutate({ id, ...input })}
          footer={
            <>
              {remove.error ? <ErrorBox message={errorMessage(remove.error)} /> : null}
              <Button variant="ghost" silent disabled={isRemoving} onPress={confirmRemove}>
                <Text className="font-semibold text-destructive">Delete expense</Text>
              </Button>
              <LastChange expense={expense.data} />
            </>
          }
        />
      ) : (
        <LoadingOrError queries={[expense]} />
      )}
    </ModalScreen>
  );
}
