import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useRefreshControl } from '@/lib/use-refresh-control';
import { cn } from '@/lib/utils';

/** Scrollable page body that clears the status bar / notch. */
export function Screen({
  children,
  hasHeader = false,
}: {
  children: ReactNode;
  /** The route shows a navigation header, which already clears the status bar. */
  hasHeader?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const refreshControl = useRefreshControl();
  return (
    // Padding outside the scroll view, so content never scrolls under the clock.
    <View className="flex-1 bg-background" style={{ paddingTop: hasHeader ? 0 : insets.top }}>
      <ScrollView
        refreshControl={refreshControl}
        contentContainerClassName={cn('gap-6 px-5 pb-10', hasHeader ? 'pt-2' : 'pt-4')}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </View>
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

/** Section title with a link on the right. */
export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <View className="flex-row items-center justify-between">
      <SectionTitle>{title}</SectionTitle>
      <Pressable role="button" hitSlop={12} className="px-1 active:opacity-60" onPress={onAction}>
        <Text className="text-sm font-semibold text-primary">{action}</Text>
      </Pressable>
    </View>
  );
}
