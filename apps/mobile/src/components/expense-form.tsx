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
import { useThemeColors } from '@/lib/use-theme-colors';

/** About what the keypad and Save button take, until they're measured. */
const KEYPAD_HEIGHT = 290;

/** How far above the keypad the form fades out. */
const FADE_HEIGHT = 40;

/**
 * How solid the fade is, from its top to its bottom. Eased rather than even, so it
 * starts gently and is fully solid just before the keypad, leaving no edge there.
 */
const FADE_STOPS = [
  { alpha: 0, at: '0%' },
  { alpha: 0.3, at: '30%' },
  { alpha: 0.7, at: '60%' },
  { alpha: 1, at: '90%' },
];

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
  const scrollY = useRef(0);
  const [keypadHeight, setKeypadHeight] = useState(KEYPAD_HEIGHT);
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

  function typeAmount(update: (entry: string) => string) {
    setEntry(update);
    // On small phones the amount scrolls away when you go down to the other fields.
    if (scrollY.current > 0) {
      scrollView.current?.scrollTo({ y: 0 });
    }
  }

  return (
    <View className="flex-1">
      <ScrollView
        ref={scrollView}
        className="flex-1"
        contentContainerClassName="flex-grow justify-center gap-4 px-5 pt-3"
        // Room to scroll the last field above the keypad. It stays while the phone's
        // keyboard is up, so nothing moves under your finger when it opens.
        contentContainerStyle={{ paddingBottom: keypadHeight + FADE_HEIGHT }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        scrollEventThrottle={16}
        onScroll={({ nativeEvent }) => {
          scrollY.current = nativeEvent.contentOffset.y;
        }}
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

      {/*
        Laid over the form rather than under it, and hidden while the phone's keyboard
        is up. iOS measures the form once, as the keyboard starts to open, to lift the
        field you tapped above it. If hiding the keypad made the form taller after
        that, the field would end up under the keyboard.
      */}
      {typing ? null : (
        <View
          className="absolute inset-x-0 bottom-0 gap-3 bg-background px-5"
          onLayout={({ nativeEvent }) => setKeypadHeight(nativeEvent.layout.height)}
        >
          <KeypadFade />
          {error ? <ErrorBox message={errorMessage(error)} /> : null}
          <Keypad entry={entry} onChange={typeAmount} />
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

/** Sits on top of the keypad, so the form fades into it instead of being cut off. */
function KeypadFade() {
  const { colors } = useThemeColors();
  // Always the keypad's own color, only more or less see-through. Fading from
  // `transparent` would pass through grey, since that's see-through black.
  const colorStops = FADE_STOPS.map(({ alpha, at }) => ({
    color: colors.background.replace(/^hsl\((.+)\)$/, `hsla($1 / ${alpha})`),
    positions: [at],
  }));
  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0"
      style={{
        bottom: '100%',
        height: FADE_HEIGHT,
        backgroundImage: [{ type: 'linear-gradient', colorStops }],
      }}
    />
  );
}
