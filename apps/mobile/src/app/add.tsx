import { ScanFilled } from '@mingcute/react-native/core-filled';
import { useMutation } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

import { ExpenseForm } from '@/components/expense-form';
import { ModalScreen } from '@/components/modal-screen';
import { useTRPC } from '@/lib/trpc';

export default function AddExpenseScreen() {
  const trpc = useTRPC();
  const create = useMutation(
    trpc.transaction.create.mutationOptions({
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.back();
      },
    }),
  );

  return (
    <ModalScreen
      title="Add expense"
      action={{
        label: 'Scan',
        icon: ScanFilled,
        // Replaces this sheet, so closing the scanner doesn't come back to an empty form.
        onPress: () => router.replace('/scan'),
      }}
    >
      <ExpenseForm
        // Still "saving" after success, so a second tap can't log it twice.
        saving={create.isPending || create.isSuccess}
        error={create.error}
        onSave={(input) => create.mutate(input)}
      />
    </ModalScreen>
  );
}
