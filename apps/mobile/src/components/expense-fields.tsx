import { useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { router } from 'expo-router';
import { CalendarDays, NotebookPen, Plus, Store } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { TextInput, View } from 'react-native';

import { CategoryBadge } from '@/components/category-badge';
import { Chip, ChipRow } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { ErrorBox } from '@/components/feedback';
import { RowDivider, RowIcon } from '@/components/list-row';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { today } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { useTRPC } from '@/lib/trpc';

type Category = RouterOutputs['category']['list'][number];
type SavedStore = RouterOutputs['store']['list'][number];

interface InitialFields {
  category?: RouterOutputs['transaction']['byId']['category'];
  /** Used until you pick a category, unless the store suggests another one. */
  suggestedCategoryId?: string | null;
  storeName?: string | null;
  date?: string | null;
  note?: string | null;
}

/** State of everything about an expense except its amount. Render it with ExpenseFields. */
export function useExpenseFields(initial: InitialFields = {}) {
  const trpc = useTRPC();
  const categories = useQuery(trpc.category.list.queryOptions());
  const stores = useQuery(trpc.store.list.queryOptions());

  const [pickedCategoryId, setPickedCategoryId] = useState(initial.category?.id);
  const [storeName, setStoreName] = useState(initial.storeName ?? '');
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

  // Until you pick a category, a known store brings the one you last used there.
  const knownStore = stores.data?.find((store) => isSameName(store.name, storeName));
  const suggestedIds = [knownStore?.lastCategoryId, initial.suggestedCategoryId];
  const suggestedCategoryId = suggestedIds.find((id) => choices.some((choice) => choice.id === id));

  return {
    categoryId: pickedCategoryId ?? suggestedCategoryId ?? undefined,
    storeName,
    date,
    note,
    setStoreName,
    setDate,
    setNote,
    pickCategory: setPickedCategoryId,
    addCategory: () => {
      setIdsBeforeNew(choices.map(({ id }) => id));
      router.push('/category-edit');
    },
    categories,
    categoryChoices: choices,
    storeChoices: matchingStores(stores.data ?? [], storeName),
    knownStore,
  };
}

export function ExpenseFields({ fields }: { fields: ReturnType<typeof useExpenseFields> }) {
  const { categories, knownStore } = fields;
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
            onPress={() => fields.pickCategory(category.id)}
          />
        ))}
        {categories.data ? (
          <Chip
            label="New"
            leading={<Icon as={Plus} size={16} className="text-muted-foreground" />}
            onPress={fields.addCategory}
          />
        ) : null}
      </ChipRow>

      {fields.storeChoices.length > 0 ? (
        <ChipRow>
          {fields.storeChoices.map((store) => {
            const selected = store === knownStore;
            return (
              <Chip
                key={store.id}
                label={store.name}
                selected={selected}
                onPress={() => fields.setStoreName(selected ? '' : store.name)}
              />
            );
          })}
        </ChipRow>
      ) : null}

      <View className="rounded-2xl bg-card">
        <FieldRow icon={<RowIcon icon={Store} />}>
          <RowInput
            value={fields.storeName}
            onChangeText={fields.setStoreName}
            placeholder="Store (optional)"
            autoCapitalize="words"
            maxLength={60}
          />
        </FieldRow>
        <RowDivider />
        <FieldRow icon={<RowIcon icon={CalendarDays} />}>
          <Text className="flex-1">Date</Text>
          <DateField value={fields.date} onChange={fields.setDate} />
        </FieldRow>
        <RowDivider />
        <FieldRow icon={<RowIcon icon={NotebookPen} />}>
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

/** The save button says what's missing instead of just being greyed out. */
export function saveLabel(hasAmount: boolean, hasCategory: boolean) {
  if (!hasAmount) return 'Enter an amount';
  if (!hasCategory) return 'Pick a category';
  return 'Save';
}

function FieldRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <View className="h-12 flex-row items-center gap-3 px-4">
      {icon}
      {children}
    </View>
  );
}

function RowInput(props: React.ComponentProps<typeof TextInput>) {
  return (
    <TextInput
      className="h-full flex-1 text-base leading-5 text-foreground placeholder:text-muted-foreground"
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

/** Recent stores; while you type, only the ones that match. */
function matchingStores(stores: SavedStore[], typed: string) {
  const search = typed.trim().toLowerCase();
  const isPicked = stores.some((store) => isSameName(store.name, typed));
  const matches =
    search && !isPicked
      ? stores.filter((store) => store.name.toLowerCase().includes(search))
      : stores;
  return matches.slice(0, 10);
}

function isSameName(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
