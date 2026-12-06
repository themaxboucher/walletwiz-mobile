import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import type { LucideIcon } from 'lucide-react-native';
import { Coins, LogOut, SunMoon, Users } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen, ScreenTitle, SectionTitle } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { authClient } from '@/lib/auth-client';
import { initials } from '@/lib/format';
import { queryClient, useTRPC } from '@/lib/trpc';

export default function SettingsScreen() {
  const trpc = useTRPC();
  const me = useQuery(trpc.user.me.queryOptions());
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
        <SectionTitle>Preferences</SectionTitle>
        <View className="rounded-2xl bg-card">
          <Row icon={Coins} label="Currency" value={me.data?.currency ?? ''} />
          <Separator className="ml-14" />
          <Row icon={SunMoon} label="Appearance" value="Matches your phone" />
          <Separator className="ml-14" />
          <Row icon={Users} label="Household" value="Not linked" />
        </View>
      </View>

      <Button
        variant="outline"
        className="h-12 rounded-xl border-border bg-card"
        disabled={signingOut}
        onPress={signOut}>
        <Icon as={LogOut} size={18} className="text-destructive" />
        <Text className="font-semibold text-destructive">Sign out</Text>
      </Button>

      <Text className="text-center text-xs text-muted-foreground">
        WalletWiz {Constants.expoConfig?.version ?? ''}
      </Text>
    </Screen>
  );
}

function Row({ icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <View className="flex-row items-center gap-3 px-4 py-3.5">
      <View className="size-7 items-center justify-center rounded-lg bg-muted">
        <Icon as={icon} size={16} className="text-muted-foreground" />
      </View>
      <Text className="flex-1 font-medium">{label}</Text>
      <Text className="text-muted-foreground">{value}</Text>
    </View>
  );
}
