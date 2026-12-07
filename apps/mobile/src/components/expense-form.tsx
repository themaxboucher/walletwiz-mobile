import type { RouterOutputs } from '@walletwiz/api';
import type { TransactionInput } from '@walletwiz/validators';
import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ExpenseFields, findProblem, useExpenseFields } from '@/components/expense-fields';
import { ErrorBox } from '@/components/feedback';
import { AmountDisplay, Keypad } from '@/components/keypad';
import { PrimaryButton } from '@/components/primary-button';
import { useSplit } from '@/components/split-fields';
import { centsToEntry, entryToCents } from '@/lib/amount-entry';
import { errorMessage } from '@/lib/errors';
import { useKeyboardVisible } from '@/lib/use-keyboard-visible';
import { cn } from '@/lib/utils';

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
  const typing = useKeyboardVisible();
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);
  const [entry, setEntry] = useState(expense ? centsToEntry(expense.totalCents) : '');
  const fields = useExpenseFields(expense);

  const amountCents = entryToCents(entry);
  const { categoryId, date, storeName, note } = fields;
  const split = useSplit({ expense, categoryId, date, totalCents: amountCents });
  const problem = findProblem(amountCents, categoryId, split);

  function save() {
    if (categoryId) {
      onSave({ amountCents, categoryId, date, storeName, note, split: split.input });
    }
  }

  return (
    <View className="flex-1">
      <ScrollView
        ref={scrollView}
        className="flex-1"
        contentContainerClassName={cn('flex-grow gap-4 px-5 py-3', !typing && 'justify-center')}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View className="py-2">
          <AmountDisplay entry={entry} />
        </View>
        <ExpenseFields
          fields={fields}
          split={split}
          // On small phones the keypad covers it.
          onSplitOpened={(y) => scrollView.current?.scrollTo({ y: y - 12 })}
        />
        {footer}
      </ScrollView>

      {/* Make room for the text fields while the phone's keyboard is up. */}
      {typing ? null : (
        <View className="gap-3 px-5">
          {error ? <ErrorBox message={errorMessage(error)} /> : null}
          <Keypad entry={entry} onChange={setEntry} />
          <PrimaryButton
            label={problem ?? 'Save'}
            loading={saving}
            disabled={problem !== null}
            onPress={save}
          />
        </View>
      )}
    </View>
  );
}
