import { CheckFilled } from '@mingcute/react-native/core-filled';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { CATEGORY_COLORS, CATEGORY_ICONS, SUGGESTED_CATEGORIES } from '@walletwiz/validators';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';

import { CategoryBadge } from '@/components/category-badge';
import { Chip, ChipRow } from '@/components/chip';
import { ErrorBox, LoadingOrError } from '@/components/feedback';
import { ModalScreen } from '@/components/modal-screen';
import { PrimaryButton } from '@/components/primary-button';
import { SectionTitle } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { categoryColor, categoryIcon } from '@/lib/categories';
import { currentMonth } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { useTRPC } from '@/lib/trpc';
import { useThemeColors } from '@/lib/use-theme-colors';
import { cn } from '@/lib/utils';

type Category = RouterOutputs['category']['list'][number];

/** Edits the category `id`, or creates one without it. */
export default function EditCategoryScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const trpc = useTRPC();
  const categories = useQuery(trpc.category.list.queryOptions());
  // Kept from when the screen opened, so archiving doesn't blank it as it closes.
  const [opened, setOpened] = useState<Category>();
  const found = categories.data?.find((category) => category.id === id);
  if (!opened && found) {
    setOpened(found);
  }

  return (
    <ModalScreen title={id ? 'Edit category' : 'New category'}>
      {categories.data && (!id || opened) ? (
        <CategoryForm category={opened} existing={categories.data} />
      ) : (
        <LoadingOrError queries={[categories]} />
      )}
    </ModalScreen>
  );
}

function CategoryForm({ category, existing }: { category?: Category; existing: Category[] }) {
  const { scheme, colors } = useThemeColors();
  const trpc = useTRPC();
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState(
    CATEGORY_ICONS.find((option) => option === category?.icon) ?? 'Shapes',
  );
  const [color, setColor] = useState(
    CATEGORY_COLORS.find((option) => option === category?.color) ?? 'teal',
  );
  const hasName = name.trim() !== '';

  const closeOnSuccess = { onSuccess: () => router.back() };
  const create = useMutation(trpc.category.create.mutationOptions(closeOnSuccess));
  const update = useMutation(trpc.category.update.mutationOptions(closeOnSuccess));
  const archive = useMutation(trpc.category.archive.mutationOptions(closeOnSuccess));
  const mutations = [create, update, archive];
  const busy = mutations.some(({ isPending, isSuccess }) => isPending || isSuccess);
  const error = mutations.find((mutation) => mutation.error)?.error;

  const takenNames = new Set(existing.map((other) => other.name.toLowerCase()));
  const suggestions = SUGGESTED_CATEGORIES.filter(
    (suggestion) => !takenNames.has(suggestion.name.toLowerCase()),
  );

  function save() {
    mutations.forEach((mutation) => mutation.reset());
    if (category) {
      update.mutate({ id: category.id, name, icon, color });
    } else {
      create.mutate({ name, icon, color });
    }
  }

  function confirmArchive({ id, name: savedName }: Category) {
    Alert.alert(
      `Archive ${savedName}?`,
      'You won’t be able to pick it for new expenses, and its budget ends this month. Past expenses keep it.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          style: 'destructive',
          onPress: () => archive.mutate({ id, month: currentMonth() }),
        },
      ],
    );
  }

  return (
    <View className="flex-1">
      <ScrollView
        contentContainerClassName="gap-6 px-5 pb-6 pt-4"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="items-center">
          <CategoryBadge category={{ icon, color }} size={72} />
        </View>

        <Input
          className="h-12 rounded-xl bg-card"
          value={name}
          onChangeText={setName}
          placeholder="Category name"
          accessibilityLabel="Category name"
          autoCapitalize="words"
          maxLength={30}
          returnKeyType="done"
        />

        {!category && suggestions.length > 0 ? (
          <View className="gap-3">
            <SectionTitle>Suggestions</SectionTitle>
            <ChipRow>
              {suggestions.map((suggestion) => (
                <Chip
                  key={suggestion.name}
                  label={suggestion.name}
                  selected={suggestion.name === name}
                  leading={<CategoryBadge category={suggestion} size={24} />}
                  onPress={() => {
                    setName(suggestion.name);
                    setIcon(suggestion.icon);
                    setColor(suggestion.color);
                  }}
                />
              ))}
            </ChipRow>
          </View>
        ) : null}

        <View className="gap-3">
          <SectionTitle>Color</SectionTitle>
          <View className="flex-row justify-between">
            {CATEGORY_COLORS.map((option) => (
              <Pressable
                key={option}
                role="button"
                accessibilityLabel={option}
                accessibilityState={{ selected: option === color }}
                hitSlop={4}
                className="size-9 items-center justify-center rounded-full"
                style={{ backgroundColor: categoryColor(option, scheme) }}
                onPress={() => {
                  Haptics.selectionAsync();
                  setColor(option);
                }}
              >
                {option === color ? <CheckFilled color="white" size={18} /> : null}
              </Pressable>
            ))}
          </View>
        </View>

        <View className="gap-3">
          <SectionTitle>Icon</SectionTitle>
          <View className="flex-row flex-wrap rounded-2xl bg-card p-2">
            {CATEGORY_ICONS.map((option) => {
              const OptionIcon = categoryIcon(option);
              const selected = option === icon;
              return (
                <Pressable
                  key={option}
                  role="button"
                  accessibilityLabel={`${option} icon`}
                  accessibilityState={{ selected }}
                  className={cn(
                    'h-12 items-center justify-center rounded-xl',
                    selected && 'bg-accent',
                  )}
                  // Six per row. An exact sixth can round up and push the last one down.
                  style={{ width: '16.6%' }}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setIcon(option);
                  }}
                >
                  <OptionIcon
                    color={selected ? colors.accentForeground : colors.mutedForeground}
                    size={22}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        {category ? (
          <Button variant="ghost" disabled={busy} onPress={() => confirmArchive(category)}>
            <Text className="font-semibold text-destructive">Archive category</Text>
          </Button>
        ) : null}
      </ScrollView>

      <View className="gap-3 px-5 pt-3">
        {error ? <ErrorBox message={errorMessage(error)} /> : null}
        <PrimaryButton
          label={hasName ? 'Save' : 'Enter a name'}
          loading={busy}
          disabled={!hasName}
          onPress={save}
        />
      </View>
    </View>
  );
}
