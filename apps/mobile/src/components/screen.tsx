import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** Scrollable page body that clears the status bar / notch. */
export function Screen({
  children,
  className,
  contentClassName,
}: {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className={cn('flex-1 bg-background', className)}
      contentContainerClassName={cn('gap-6 px-5 pb-10', contentClassName)}
      contentContainerStyle={{ paddingTop: insets.top + 16 }}
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

/** Large page title, like iOS large titles. */
export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View className="gap-1">
      <Text className="text-3xl font-bold tracking-tight">{title}</Text>
      {subtitle ? <Text className="text-muted-foreground">{subtitle}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </Text>
  );
}
