import { WarningFilled } from '@mingcute/react-native/core-filled';
import type { RouterInputs, RouterOutputs } from '@walletwiz/api';
import { randomUUID } from 'expo-crypto';
import { type ReactNode, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ExpenseFields, findProblem, useExpenseFields } from '@/components/expense-fields';
import { ErrorBox } from '@/components/feedback';
import { MoneyInput } from '@/components/money-input';
import { PhotoThumbnail } from '@/components/photo-thumbnail';
import { PrimaryButton } from '@/components/primary-button';
import { type ItemDraft, ReceiptItems } from '@/components/receipt-items';
import { useSplit } from '@/components/split-fields';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import { useReceiptPhotos } from '@/lib/receipt-photos';
import { useCurrency } from '@/lib/use-currency';

type Receipt = RouterOutputs['receipt']['byId'];

/**
 * Checks what was read from a receipt before it becomes an expense. The same form
 * fills in a receipt that couldn't be read, and edits one that's already saved.
 */
export function ReceiptForm({
  receipt,
  saving,
  error,
  onSave,
  header,
  footer,
}: {
  receipt: Receipt;
  saving: boolean;
  error: unknown;
  onSave: (input: RouterInputs['receipt']['save']) => void;
  header?: ReactNode;
  footer: ReactNode;
}) {
  const photos = useReceiptPhotos(receipt.id, receipt.pageCount);
  const [amountCents, setAmountCents] = useState(Math.max(receipt.totalCents ?? 0, 0));
  const [items, setItems] = useState<ItemDraft[]>(() =>
    receipt.items.map((item) => ({ ...item, key: randomUUID() })),
  );
  const fields = useExpenseFields({
    category: receipt.expense?.category,
    suggestedCategoryId: receipt.suggestedCategoryId,
    storeName: receipt.storeName,
    date: receipt.date,
    note: receipt.expense?.note,
    paidByYou: receipt.expense?.paidByYou,
  });

  const { categoryId, date, storeName, note } = fields;
  const split = useSplit({
    expense: receipt.expense,
    categoryId,
    date,
    totalCents: amountCents,
  });
  const hasUnnamedItem = items.some(({ name }) => !name.trim());
  const problem = hasUnnamedItem ? 'Name every item' : findProblem(amountCents, categoryId, split);
  const sums = addUp(receipt, items);
  const isOff = items.length > 0 && amountCents > 0 && sums.allCents !== amountCents;

  function save() {
    if (categoryId) {
      onSave({
        id: receipt.id,
        amountCents,
        categoryId,
        date,
        storeName,
        note,
        split: split.input,
        items: items.map(({ key: _key, ...item }) => item),
      });
    }
  }

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-5 px-5 pb-6 pt-3"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        {header}
        <View className="items-center">
          <MoneyInput
            cents={amountCents}
            label="Total"
            className="h-20 self-stretch text-center text-6xl font-bold leading-[68px] tracking-tight text-foreground placeholder:text-muted-foreground/50"
            onChange={setAmountCents}
          />
          {isOff ? (
            <View className="flex-row items-center gap-1.5">
              <Icon as={WarningFilled} size={16} className="text-warning" />
              <Text className="text-sm">Doesn’t match the items below</Text>
            </View>
          ) : null}
        </View>
        {photos.data ? (
          <View className="flex-row justify-center gap-2">
            {photos.data.map((uri, index) => (
              <PhotoThumbnail key={uri} uri={uri} page={index + 1} className="w-14" />
            ))}
          </View>
        ) : null}
        <ExpenseFields fields={fields} split={split} />
        <ReceiptItems items={items} onChange={setItems} />
        {items.length > 0 ? (
          <Breakdown
            receipt={receipt}
            sums={sums}
            offByCents={isOff ? sums.allCents - amountCents : 0}
          />
        ) : null}
        {footer}
      </ScrollView>

      <View className="gap-3 px-5 pt-3">
        {error ? <ErrorBox message={errorMessage(error)} /> : null}
        <PrimaryButton
          label={problem ?? 'Save'}
          loading={saving}
          disabled={problem !== null}
          onPress={save}
        />
      </View>
    </View>
  );
}

function addUp(receipt: Receipt, items: ItemDraft[]) {
  const itemsCents = items.reduce((sum, item) => sum + item.totalCents, 0);
  const discountCents = items.reduce(
    (sum, item) => sum + item.discountCents,
    receipt.discountCents,
  );
  return {
    itemsCents,
    discountCents,
    allCents: itemsCents - discountCents + receipt.taxCents + receipt.feesCents,
  };
}

/** How the items lead to the total, with a warning if they don't. */
function Breakdown({
  receipt,
  sums,
  offByCents,
}: {
  receipt: Receipt;
  sums: ReturnType<typeof addUp>;
  offByCents: number;
}) {
  const currency = useCurrency();
  return (
    <View className="gap-2 rounded-2xl bg-card px-5 py-4">
      <BreakdownRow label="Items" cents={sums.itemsCents} />
      {sums.discountCents > 0 ? (
        <BreakdownRow label="Discounts" cents={-sums.discountCents} />
      ) : null}
      {receipt.taxCents !== 0 ? <BreakdownRow label="Tax" cents={receipt.taxCents} /> : null}
      {receipt.feesCents !== 0 ? (
        <BreakdownRow label="Fees and deposits" cents={receipt.feesCents} />
      ) : null}
      <View className="my-1 h-px bg-border" />
      <BreakdownRow label="Adds up to" cents={sums.allCents} strong />
      {offByCents !== 0 ? (
        <View className="flex-row gap-2 pt-1">
          <Icon as={WarningFilled} size={16} className="mt-0.5 text-warning" />
          <Text className="flex-1 text-sm leading-5">
            {`That’s ${formatMoney(Math.abs(offByCents), currency)} ${
              offByCents > 0 ? 'more' : 'less'
            } than the total. An item may be missing or misread.`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function BreakdownRow({
  label,
  cents,
  strong = false,
}: {
  label: string;
  cents: number;
  strong?: boolean;
}) {
  const currency = useCurrency();
  const style = strong ? 'font-semibold' : 'text-muted-foreground';
  return (
    <View className="flex-row justify-between">
      <Text className={style}>{label}</Text>
      <Text className={style} style={{ fontVariant: ['tabular-nums'] }}>
        {formatMoney(cents, currency)}
      </Text>
    </View>
  );
}
