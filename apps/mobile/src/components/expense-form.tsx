import type { RouterOutputs } from '@walletwiz/api';
import type { TransactionInput } from '@walletwiz/validators';
import { type ReactNode, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ExpenseFields, findProblem, useExpenseFields } from '@/components/expense-fields';
import { ErrorBox } from '@/components/feedback';
import { AmountInput } from '@/components/money-input';
import { PrimaryButton } from '@/components/primary-button';
import { useSplit } from '@/components/split-fields';
import { errorMessage } from '@/lib/errors';

/** Amount-first form for a new expense, or for editing `expense`. */
export function ExpenseForm({
  expense,
  saving,
  error,
  onSave,
  footer,
}: {
  expense?: RouterOutputs['transaction']['byId'];
  saving: boolean;
  error: unknown;
  onSave: (input: TransactionInput) => void;
  footer?: ReactNode;
}) {
  const [amountCents, setAmountCents] = useState(expense?.totalCents ?? 0);
  const fields = useExpenseFields(expense);

  const { categoryId, date, merchant, note } = fields;
  const split = useSplit({ expense, categoryId, totalCents: amountCents });
  const problem = findProblem(amountCents, categoryId, split);

  function save() {
    if (categoryId) {
      onSave({
        amountCents,
        categoryId,
        date,
        merchantName: merchant?.name ?? '',
        merchantDomain: merchant?.domain,
        note,
        split: split.input,
      });
    }
  }

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-5 pb-6 pt-3"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        <AmountInput
          cents={amountCents}
          label="Amount"
          // A new expense starts with its amount. An existing one already has it.
          autoFocus={!expense}
          onChange={setAmountCents}
        />
        <ExpenseFields fields={fields} split={split} />
        {footer}
      </ScrollView>

      <View className="gap-3 px-5 pt-3">
        {error ? <ErrorBox message={errorMessage(error)} /> : null}
        <PrimaryButton
          label={problem ?? 'Save'}
          loading={saving}
          disabled={problem !== null}
          silent
          onPress={save}
        />
      </View>
    </View>
  );
}
