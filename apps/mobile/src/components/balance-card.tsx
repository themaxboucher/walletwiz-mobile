import { GroupFilled } from '@mingcute/react-native/core-filled';
import type { RouterOutputs } from '@walletwiz/api';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/format';
import { balanceLabel } from '@/lib/household';
import { useCurrency } from '@/lib/use-currency';

/** Who owes whom, with a button to settle up. */
export function BalanceCard({
  household,
  onPress,
}: {
  household: NonNullable<RouterOutputs['household']['current']>;
  onPress?: () => void;
}) {
  const currency = useCurrency();
  const { balanceCents } = household;
  return (
    <Pressable
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      className="flex-row items-center gap-3 rounded-2xl bg-card p-4 active:opacity-60"
      onPress={onPress}
    >
      <View className="size-10 items-center justify-center rounded-full bg-accent">
        <Icon as={GroupFilled} size={19} className="text-accent-foreground" />
      </View>
      <View className="flex-1">
        <Text
          numberOfLines={1}
          className={balanceCents === 0 ? 'font-medium' : 'text-sm text-muted-foreground'}
        >
          {balanceLabel(household)}
        </Text>
        {balanceCents !== 0 ? (
          <Text numberOfLines={1} adjustsFontSizeToFit className="text-2xl font-bold">
            {formatMoney(Math.abs(balanceCents), currency)}
          </Text>
        ) : null}
      </View>
      {balanceCents !== 0 ? (
        <Button
          variant="secondary"
          className="h-10 bg-accent"
          onPress={() => router.push('/settle-up')}
        >
          <Text className="font-semibold text-accent-foreground">Settle up</Text>
        </Button>
      ) : null}
    </Pressable>
  );
}
