import { useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import type { TransactionInput } from '@walletwiz/validators';
import { router } from 'expo-router';
import { CalendarDays, NotebookPen, Plus, Store } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { CategoryBadge } from '@/components/category-badge';
import { Chip, ChipRow } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { ErrorBox } from '@/components/feedback';
import { AmountDisplay, Keypad } from '@/components/keypad';
import { RowDivider, RowIcon } from '@/components/list-row';
import { PrimaryButton } from '@/components/primary-button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { centsToEntry, entryToCents } from '@/lib/amount-entry';
import { today } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { useTRPC } from '@/lib/trpc';
import { useKeyboardVisible } from '@/lib/use-keyboard-visible';
import { cn } from '@/lib/utils';

type Transaction = RouterOutputs['transaction']['byId'];
type Category = RouterOutputs['category']['list'][number];
type SavedStore = RouterOutputs['store']['list'][number];

/** Amount-first form for a new expense, or for editing `expense`. */
export function ExpenseForm({
  expense,
  saving,
  error,
  onSave,
  footer,
}: {
  expense?: Transaction;
  saving: boolean;
  error: unknown;
  onSave: (input: TransactionInput) => void;
  footer?: ReactNode;
}) {
  const trpc = useTRPC();
  const categories = useQuery(trpc.category.list.queryOptions());
  const stores = useQuery(trpc.store.list.queryOptions());
  const typing = useKeyboardVisible();

  const [entry, setEntry] = useState(expense ? centsToEntry(expense.amountCents) : '');
  const [pickedCategoryId, setPickedCategoryId] = useState(expense?.category.id);
  const [storeName, setStoreName] = useState(expense?.storeName ?? '');
  const [date, setDate] = useState(expense?.date ?? today());
  const [note, setNote] = useState(expense?.note ?? '');
  const [idsBeforeNew, setIdsBeforeNew] = useState<string[]>();

  const choices = categoryChoices(categories.data ?? [], expense?.category);
  const storeChoices = matchingStores(stores.data ?? [], storeName);

  // A category created with the New chip is picked as soon as it arrives.
  const created = idsBeforeNew && choices.find(({ id }) => !idsBeforeNew.includes(id));
  if (created) {
    setPickedCategoryId(created.id);
    setIdsBeforeNew(undefined);
  }

  // Until you pick a category, a known store brings the one you last used there.
  const knownStore = stores.data?.find((store) => isSameName(store.name, storeName));
  const suggestedCategory = choices.find(({ id }) => id === knownStore?.lastCategoryId);
  const categoryId = pickedCategoryId ?? suggestedCategory?.id;

  const amountCents = entryToCents(entry);

  function save() {
    if (categoryId) {
      onSave({ amountCents, categoryId, date, storeName, note });
    }
  }

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName={cn('flex-grow gap-4 px-5 py-3', !typing && 'justify-center')}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View className="py-2">
          <AmountDisplay entry={entry} />
        </View>

        {categories.error ? <ErrorBox message={errorMessage(categories.error)} /> : null}
        {/* key scrolls the row back to the start, where a new category shows up */}
        <ChipRow key={choices.length}>
          {choices.map((category) => (
            <Chip
              key={category.id}
              label={category.name}
              selected={category.id === categoryId}
              leading={<CategoryBadge category={category} size={24} />}
              onPress={() => setPickedCategoryId(category.id)}
            />
          ))}
          {categories.data ? (
            <Chip
              label="New"
              leading={<Icon as={Plus} size={16} className="text-muted-foreground" />}
              onPress={() => {
                setIdsBeforeNew(choices.map(({ id }) => id));
                router.push('/category-edit');
              }}
            />
          ) : null}
        </ChipRow>

        {storeChoices.length > 0 ? (
          <ChipRow>
            {storeChoices.map((store) => {
              const selected = store === knownStore;
              return (
                <Chip
                  key={store.id}
                  label={store.name}
                  selected={selected}
                  onPress={() => setStoreName(selected ? '' : store.name)}
                />
              );
            })}
          </ChipRow>
        ) : null}

        <View className="rounded-2xl bg-card">
          <FieldRow icon={<RowIcon icon={Store} />}>
            <RowInput
              value={storeName}
              onChangeText={setStoreName}
              placeholder="Store (optional)"
              autoCapitalize="words"
              maxLength={60}
            />
          </FieldRow>
          <RowDivider />
          <FieldRow icon={<RowIcon icon={CalendarDays} />}>
            <Text className="flex-1">Date</Text>
            <DateField value={date} onChange={setDate} />
          </FieldRow>
          <RowDivider />
          <FieldRow icon={<RowIcon icon={NotebookPen} />}>
            <RowInput
              value={note}
              onChangeText={setNote}
              placeholder="Note (optional)"
              maxLength={200}
            />
          </FieldRow>
        </View>

        {footer}
      </ScrollView>

      {/* Make room for the text fields while the phone's keyboard is up. */}
      {typing ? null : (
        <View className="gap-3 px-5">
          {error ? <ErrorBox message={errorMessage(error)} /> : null}
          <Keypad entry={entry} onChange={setEntry} />
          <PrimaryButton
            label={saveLabel(amountCents > 0, !!categoryId)}
            loading={saving}
            disabled={amountCents === 0 || !categoryId}
            onPress={save}
          />
        </View>
      )}
    </View>
  );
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

/** The button says what's missing instead of just being greyed out. */
function saveLabel(hasAmount: boolean, hasCategory: boolean) {
  if (!hasAmount) return 'Enter an amount';
  if (!hasCategory) return 'Pick a category';
  return 'Save';
}

/** Recently used first. An edited expense's own category leads, even if archived. */
function categoryChoices(categories: Category[], current?: Transaction['category']) {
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
