import { CloseCircleFilled, SearchFilled } from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Modal, ScrollView, TextInput, View } from 'react-native';

import { MerchantLogo } from '@/components/merchant-logo';
import { ModalScreen } from '@/components/modal-screen';
import { SectionTitle } from '@/components/screen';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { canSearchBrands, searchBrands } from '@/lib/brandfetch';
import { isSameName } from '@/lib/merchants';
import { useThemeColors } from '@/lib/use-theme-colors';

export type SavedMerchant = RouterOutputs['merchant']['list'][number];

export interface PickedMerchant {
  name: string;
  /** Null shows no logo. */
  domain: string | null;
}

interface PickerProps {
  title: string;
  /** What the search starts with, usually the current name. Typing replaces it. */
  initialSearch: string;
  /** Yours come first, and you can use any name. Without this, only a brand can be picked. */
  yours?: SavedMerchant[];
  onPick: (merchant: PickedMerchant) => void;
  onClose: () => void;
}

/** Sheet to find a merchant among yours and Brandfetch's brands, or to type any name. */
export function MerchantPicker({ visible, ...props }: PickerProps & { visible: boolean }) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      allowSwipeDismissal
      onRequestClose={props.onClose}
    >
      <ModalScreen title={props.title} onClose={props.onClose}>
        <Search {...props} />
      </ModalScreen>
    </Modal>
  );
}

function Search({ initialSearch, yours, onPick }: PickerProps) {
  const { colors } = useThemeColors();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [search, setSearch] = useState(initialSearch);
  const typed = search.trim().replace(/\s+/g, ' ');

  // Brandfetch is only asked once you pause, and once per search.
  const searched = useSettled(typed);
  const canSearch = canSearchBrands && typed.length >= 2;
  const brands = useQuery({
    queryKey: ['brands', searched.toLowerCase()],
    queryFn: ({ signal }) => searchBrands(searched, signal),
    enabled: canSearch && searched.length >= 2,
    staleTime: Infinity,
    retry: 1,
  });
  const isSearching = canSearch && (brands.isFetching || searched !== typed);

  const matches = typed
    ? (yours ?? [])
        .filter(({ name }) => name.toLowerCase().includes(typed.toLowerCase()))
        .slice(0, 5)
    : (yours ?? []);
  const sameName = yours?.find(({ name }) => isSameName(name, typed));
  const newBrands = (brands.data ?? []).filter(
    ({ domain }) => !matches.some((match) => match.domain === domain),
  );

  function pick(merchant: PickedMerchant) {
    Keyboard.dismiss();
    onPick(merchant);
  }

  function submit() {
    if (yours && typed) {
      pick(sameName ?? { name: typed, domain: null });
    }
  }

  return (
    <>
      <View className="px-5 pb-2 pt-2">
        <View className="h-12 flex-row items-center gap-2.5 rounded-2xl bg-card px-4">
          <Icon as={SearchFilled} size={18} className="text-muted-foreground" />
          <TextInput
            ref={field}
            className="h-full flex-1 font-sans text-base leading-5 text-foreground selection:text-primary placeholder:text-muted-foreground"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={submit}
            placeholder="Name or website"
            accessibilityLabel="Merchant name or website"
            autoFocus
            // selectTextOnFocus does nothing on iOS when the field focuses itself.
            onFocus={() => field.current?.setSelection(0, search.length)}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={60}
            returnKeyType="done"
          />
          {search ? <ClearButton label="Clear search" onPress={() => setSearch('')} /> : null}
        </View>
      </View>

      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-6 pt-3"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        {matches.length > 0 ? (
          <Results title={typed ? 'Your merchants' : 'Recent'}>
            {matches.map((merchant) => (
              <ResultRow
                key={merchant.id}
                name={merchant.name}
                domain={merchant.domain}
                onPress={() => pick(merchant)}
              />
            ))}
          </Results>
        ) : null}

        {canSearch && (newBrands.length > 0 || isSearching) ? (
          <Results title="Brands">
            {newBrands.map(({ name, domain }) => (
              <ResultRow
                key={domain}
                name={name}
                domain={domain}
                detail={domain}
                // One of yours with this website keeps the name you gave it.
                onPress={() =>
                  pick(yours?.find((merchant) => merchant.domain === domain) ?? { name, domain })
                }
              />
            ))}
            {newBrands.length === 0 ? (
              <View className="h-16 items-center justify-center">
                <ActivityIndicator color={colors.mutedForeground} />
              </View>
            ) : null}
          </Results>
        ) : null}

        {yours && typed && !sameName ? (
          <Results title="Not listed?">
            <ResultRow
              name={`Use “${typed}”`}
              detail="Without a logo"
              onPress={() => pick({ name: typed, domain: null })}
            />
          </Results>
        ) : null}

        {canSearch && !isSearching ? (
          <Text className="px-1 text-center text-sm leading-5 text-muted-foreground">
            {brands.error
              ? 'Brands couldn’t be searched. Check your connection and try again.'
              : 'Can’t find a brand? Type its website, such as metro.ca.'}
          </Text>
        ) : null}
      </ScrollView>
    </>
  );
}

function Results({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <SectionTitle>{title}</SectionTitle>
      <View className="rounded-2xl bg-card py-1">{children}</View>
    </View>
  );
}

function ResultRow({
  name,
  domain,
  detail,
  onPress,
}: {
  name: string;
  domain?: string | null;
  detail?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="button"
      className="min-h-[56px] flex-row items-center gap-3 px-4 py-2 active:opacity-60"
      onPress={onPress}
    >
      <MerchantLogo domain={domain} size={36} />
      <View className="flex-1">
        <Text numberOfLines={1} className="font-medium">
          {name}
        </Text>
        {detail ? (
          <Text numberOfLines={1} className="text-sm text-muted-foreground">
            {detail}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

/** The ✕ at the end of a field. */
export function ClearButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      hitSlop={12}
      className="active:opacity-60"
      onPress={onPress}
    >
      <Icon as={CloseCircleFilled} size={18} className="text-muted-foreground" />
    </Pressable>
  );
}

/** The value once it has stopped changing for a moment. */
function useSettled(value: string) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), 350);
    return () => clearTimeout(timer);
  }, [value]);
  return settled;
}
