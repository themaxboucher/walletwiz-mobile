import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, ScrollView } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export function Chip({
  label,
  selected = false,
  leading,
  onPress,
}: {
  label: string;
  selected?: boolean;
  leading?: ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="button"
      accessibilityState={{ selected }}
      className={cn(
        'h-10 flex-row items-center gap-2 rounded-full border px-3.5 active:opacity-70',
        selected ? 'border-primary bg-accent' : 'border-border bg-card',
      )}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
    >
      {leading}
      <Text className={cn('text-sm font-medium', selected && 'text-accent-foreground')}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Chips in one row that scrolls sideways to the edges of the screen. */
export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      className="-mx-5 flex-grow-0"
      contentContainerClassName="gap-2 px-5"
    >
      {children}
    </ScrollView>
  );
}
