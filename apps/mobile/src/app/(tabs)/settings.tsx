import {
  ChartPieFilled,
  Classify2Filled,
  CoinFilled,
  ContrastFilled,
  ExitFilled,
  GroupFilled,
  NotificationFilled,
  PaletteFilled,
  RightFilled,
  StoreFilled,
} from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ColorSwatches } from '@/components/color-swatches';
import { InitialsBadge } from '@/components/initials-badge';
import { ListRow, RowDivider, RowIcon } from '@/components/list-row';
import { Screen, ScreenTitle, SectionTitle } from '@/components/screen';
import { Segments } from '@/components/segments';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { changeAppearance, useAppearance, type ThemeMode } from '@/lib/appearance';
import { authClient } from '@/lib/auth-client';
import { firstName } from '@/lib/format';
import { canNotify, useNotificationSetting } from '@/lib/notifications';
import { themeColors } from '@/lib/theme';
import { queryClient, useTRPC } from '@/lib/trpc';
import { useThemeColors } from '@/lib/use-theme-colors';

const THEME_MODES: { label: string; value: ThemeMode }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

export default function SettingsScreen() {
  const trpc = useTRPC();
  const me = useQuery(trpc.user.me.queryOptions());
  const household = useQuery(trpc.household.current.queryOptions());
  const notifications = useNotificationSetting();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    // Don't leave the previous user's data in the cache.
    queryClient.clear();
  }

  return (
    <Screen>
      <ScreenTitle title="Settings" />

      <Pressable
        role="button"
        accessibilityHint="Edits your name"
        className="flex-row items-center gap-4 rounded-2xl bg-card p-4 active:opacity-60"
        onPress={() => router.push('/name-edit')}
      >
        <InitialsBadge name={me.data?.name ?? ''} />
        <View className="flex-1 gap-0.5">
          <Text className="text-lg font-semibold">{me.data?.name ?? ' '}</Text>
          <Text className="text-sm text-muted-foreground">{me.data?.email ?? ' '}</Text>
        </View>
        <Icon as={RightFilled} size={18} className="text-muted-foreground" />
      </Pressable>

      <View className="gap-3">
        <SectionTitle>Spending</SectionTitle>
        <View className="rounded-2xl bg-card">
          <ListRow
            leading={<RowIcon icon={ChartPieFilled} />}
            label="Budgets"
            onPress={() => router.push('/budgets')}
          />
          <RowDivider />
          <ListRow
            leading={<RowIcon icon={Classify2Filled} />}
            label="Categories"
            onPress={() => router.push('/categories')}
          />
          <RowDivider />
          <ListRow
            leading={<RowIcon icon={StoreFilled} />}
            label="Merchants"
            onPress={() => router.push('/merchants')}
          />
          <RowDivider />
          <ListRow
            leading={<RowIcon icon={GroupFilled} />}
            label="Household"
            value={household.data ? firstName(household.data.partnerName) : 'Not linked'}
            onPress={() => router.push('/household')}
          />
        </View>
      </View>

      <View className="gap-3">
        <SectionTitle>Preferences</SectionTitle>
        <View className="rounded-2xl bg-card">
          {canNotify ? (
            <>
              <ListRow
                leading={<RowIcon icon={NotificationFilled} />}
                label="Notifications"
                value={notifications.isOn ? 'On' : 'Off'}
                onPress={notifications.change}
              />
              <RowDivider />
            </>
          ) : null}
          <ListRow
            leading={<RowIcon icon={CoinFilled} />}
            label="Currency"
            value={me.data?.currency ?? ''}
          />
        </View>
      </View>

      <AppearanceSection />

      <Button
        variant="outline"
        className="h-12 border-border bg-card"
        disabled={signingOut}
        onPress={signOut}
      >
        <Icon as={ExitFilled} size={18} className="text-destructive" />
        <Text className="font-semibold text-destructive">Sign out</Text>
      </Button>

      <Text className="text-center text-xs text-muted-foreground">
        WalletWiz {Constants.expoConfig?.version ?? ''}
      </Text>
    </Screen>
  );
}

function AppearanceSection() {
  const { mode, primaryColor } = useAppearance();
  const { scheme, colors } = useThemeColors();
  return (
    <View className="gap-3">
      <SectionTitle>Appearance</SectionTitle>
      <View className="rounded-2xl bg-card">
        {/* On a narrow screen or with large text, the options go below the label. */}
        <View className="min-h-12 flex-row flex-wrap items-center gap-x-3 gap-y-2 px-4 py-1.5">
          <RowIcon icon={ContrastFilled} />
          <Text className="grow font-medium">Theme</Text>
          <Segments
            options={THEME_MODES}
            value={mode}
            onChange={(value) => changeAppearance({ mode: value })}
          />
        </View>
        <RowDivider />
        <ListRow leading={<RowIcon icon={PaletteFilled} />} label="Color" />
        <View className="px-4 pb-4 pt-1">
          <ColorSwatches
            value={primaryColor}
            colorOf={(option) => themeColors(option, scheme).primary}
            checkColor={colors.primaryForeground}
            onChange={(value) => changeAppearance({ primaryColor: value })}
          />
        </View>
      </View>
    </View>
  );
}
