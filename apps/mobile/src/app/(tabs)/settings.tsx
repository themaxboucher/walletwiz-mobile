import {
  ChartPieFilled,
  Classify2Filled,
  CoinFilled,
  ContrastFilled,
  ExitFilled,
  GroupFilled,
  NotificationFilled,
} from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ListRow, RowDivider, RowIcon } from '@/components/list-row';
import { Screen, ScreenTitle, SectionTitle } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { authClient } from '@/lib/auth-client';
import { firstName, initials } from '@/lib/format';
import { canNotify, useNotificationSetting } from '@/lib/notifications';
import { queryClient, useTRPC } from '@/lib/trpc';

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

      <View className="flex-row items-center gap-4 rounded-2xl bg-card p-4">
        <View className="size-12 items-center justify-center rounded-full bg-accent">
          <Text className="text-lg font-semibold text-accent-foreground">
            {me.data ? initials(me.data.name) : ''}
          </Text>
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-lg font-semibold">{me.data?.name ?? ' '}</Text>
          <Text className="text-sm text-muted-foreground">{me.data?.email ?? ' '}</Text>
        </View>
      </View>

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
          <RowDivider />
          <ListRow
            leading={<RowIcon icon={ContrastFilled} />}
            label="Appearance"
            value="Matches your phone"
          />
        </View>
      </View>

      <Button
        variant="outline"
        className="h-12 rounded-xl border-border bg-card"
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
