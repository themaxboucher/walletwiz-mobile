import {
  AddFilled,
  Calendar2Filled,
  EditFilled,
  StoreFilled,
} from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, TextInput, View } from 'react-native';

import { CategoryBadge } from '@/components/category-badge';
import { Chip, ChipRow } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { ErrorBox } from '@/components/feedback';
import { FieldRow, RowDivider, RowIcon } from '@/components/list-row';
import { MerchantLogo } from '@/components/merchant-logo';
import { ClearButton, MerchantPicker, type PickedMerchant } from '@/components/merchant-picker';
import { SplitFields, type useSplit } from '@/components/split-fields';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { today } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { isSameName } from '@/lib/merchants';
import { useTRPC } from '@/lib/trpc';
import { cn } from '@/lib/utils';

type Category = RouterOutputs['category']['list'][number];

interface InitialFields {
  category?: RouterOutputs['transaction']['byId']['category'];
  /** Used until you pick a category, unless the merchant suggests another one. */
  suggestedCategoryId?: string | null;
  merchantName?: string | null;
  merchantDomain?: string | null;
  date?: string | null;
  note?: string | null;
}

/** State of everything about an expense except its amount and split. Render it with ExpenseFields. */
export function useExpenseFields(initial: InitialFields = {}) {
  const trpc = useTRPC();
  const categories = useQuery(trpc.category.list.queryOptions());
  const merchants = useQuery(trpc.merchant.list.queryOptions());

  const [pickedCategoryId, setPickedCategoryId] = useState(initial.category?.id);
  const [merchant, setMerchant] = useState<PickedMerchant | null>(
    initial.merchantName
      ? { name: initial.merchantName, domain: initial.merchantDomain ?? null }
      : null,
  );
  const [date, setDate] = useState(initial.date ?? today());
  const [note, setNote] = useState(initial.note ?? '');
  const [idsBeforeNew, setIdsBeforeNew] = useState<string[]>();

  const choices = categoryChoices(categories.data ?? [], initial.category);

  // A category created with the New chip is picked as soon as it arrives.
  const created = idsBeforeNew && choices.find(({ id }) => !idsBeforeNew.includes(id));
  if (created) {
    setPickedCategoryId(created.id);
    setIdsBeforeNew(undefined);
  }

  // Until you pick a category, a merchant you've used brings the one you last used there.
  const known = merchants.data?.find(({ name }) => merchant && isSameName(name, merchant.name));
  const suggestedIds = [known?.lastCategoryId, initial.suggestedCategoryId];
  const suggestedCategoryId = suggestedIds.find((id) => choices.some((choice) => choice.id === id));

  return {
    categoryId: pickedCategoryId ?? suggestedCategoryId ?? undefined,
    merchant,
    date,
    note,
    setMerchant,
    setDate,
    setNote,
    pickCategory: setPickedCategoryId,
    addCategory: () => {
      setIdsBeforeNew(choices.map(({ id }) => id));
      router.push('/category-edit');
    },
    categories,
    canAddCategory: !!categories.data,
    categoryChoices: choices,
    /** The ones you've used, most recent first. */
    merchants: merchants.data ?? [],
  };
}

export function ExpenseFields({
  fields,
  split,
}: {
  fields: ReturnType<typeof useExpenseFields>;
  split: ReturnType<typeof useSplit>;
}) {
  const { categories, merchant, merchants } = fields;
  return (
    <>
      {categories.error ? <ErrorBox message={errorMessage(categories.error)} /> : null}
      {/* key scrolls the row back to the start, where a new category shows up */}
      <ChipRow key={fields.categoryChoices.length}>
        {fields.categoryChoices.map((category) => (
          <Chip
            key={category.id}
            label={category.name}
            selected={category.id === fields.categoryId}
            leading={<CategoryBadge category={category} size={24} />}
            onPress={() => {
              Keyboard.dismiss();
              fields.pickCategory(category.id);
            }}
          />
        ))}
        {fields.canAddCategory ? (
          <Chip
            label="New"
            leading={<Icon as={AddFilled} size={16} className="text-muted-foreground" />}
            onPress={fields.addCategory}
          />
        ) : null}
      </ChipRow>

      {merchants.length > 0 ? (
        <ChipRow>
          {merchants.slice(0, 10).map(({ id, name, domain }) => {
            const selected = !!merchant && isSameName(name, merchant.name);
            return (
              <Chip
                key={id}
                label={name}
                selected={selected}
                leading={domain ? <MerchantLogo domain={domain} size={24} /> : undefined}
                onPress={() => {
                  Keyboard.dismiss();
                  fields.setMerchant(selected ? null : { name, domain });
                }}
              />
            );
          })}
        </ChipRow>
      ) : null}

      <View className="rounded-2xl bg-card">
        {split.isLinked ? <SplitFields split={split} /> : null}
        <MerchantField fields={fields} />
        <RowDivider />
        <FieldRow icon={<RowIcon icon={Calendar2Filled} />}>
          <Text className="flex-1">Date</Text>
          {/* Otherwise iOS brings the keyboard back when the calendar closes. */}
          <View onTouchStart={() => Keyboard.dismiss()}>
            <DateField value={fields.date} onChange={fields.setDate} />
          </View>
        </FieldRow>
        <RowDivider />
        <FieldRow icon={<RowIcon icon={EditFilled} />}>
          <RowInput
            value={fields.note}
            onChangeText={fields.setNote}
            placeholder="Note (optional)"
            maxLength={200}
          />
        </FieldRow>
      </View>
    </>
  );
}

function MerchantField({ fields }: { fields: ReturnType<typeof useExpenseFields> }) {
  const { merchant, merchants, setMerchant } = fields;
  const [picking, setPicking] = useState(false);
  return (
    <>
      <View className="h-12 flex-row items-center gap-3 pr-4">
        <Pressable
          role="button"
          accessibilityLabel={merchant ? `Merchant, ${merchant.name}` : undefined}
          className="h-full flex-1 flex-row items-center gap-3 pl-4 active:opacity-60"
          onPress={() => {
            // Otherwise iOS brings the keyboard back when the sheet closes.
            Keyboard.dismiss();
            setPicking(true);
          }}
        >
          <MerchantLogo
            domain={merchant?.domain}
            size={28}
            fallback={<RowIcon icon={StoreFilled} />}
          />
          <Text numberOfLines={1} className={cn('flex-1', !merchant && 'text-muted-foreground')}>
            {merchant?.name ?? 'Merchant (optional)'}
          </Text>
        </Pressable>
        {merchant ? (
          <ClearButton label="Remove merchant" onPress={() => setMerchant(null)} />
        ) : null}
      </View>
      <MerchantPicker
        visible={picking}
        title="Merchant"
        initialSearch={merchant?.name ?? ''}
        yours={merchants}
        onPick={({ name, domain }) => {
          setMerchant({ name, domain });
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </>
  );
}

/** What keeps the expense from being saved. The save button shows it instead of "Save". */
export function findProblem(
  amountCents: number,
  categoryId: string | undefined,
  split: ReturnType<typeof useSplit>,
) {
  if (amountCents <= 0) return 'Enter an amount';
  if (!categoryId) return 'Pick a category';
  if (split.isLoading) return 'Loading…';
  if (split.isOverTotal) return 'Lower your share';
  return null;
}

function RowInput(props: React.ComponentProps<typeof TextInput>) {
  return (
    <TextInput
      className="h-full flex-1 font-sans text-base leading-5 text-foreground selection:text-primary placeholder:text-muted-foreground"
      accessibilityLabel={props.placeholder}
      returnKeyType="done"
      {...props}
    />
  );
}

/** Recently used first. An edited expense's own category leads, even if archived. */
function categoryChoices(categories: Category[], current: InitialFields['category']) {
  const byRecentUse = [...categories].sort(
    (a, b) => b.lastUsedAt.getTime() - a.lastUsedAt.getTime(),
  );
  return current ? [current, ...byRecentUse.filter(({ id }) => id !== current.id)] : byRecentUse;
}
