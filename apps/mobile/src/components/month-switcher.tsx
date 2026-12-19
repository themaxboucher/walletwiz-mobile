import { LeftFilled, RightFilled } from '@mingcute/react-native/core-filled';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Icon, type MingCuteIcon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { addMonths, currentMonth, monthAndYear } from '@/lib/dates';
import { cn } from '@/lib/utils';

/** Steps through months by changing the route's `month` param. */
export function MonthSwitcher({ month }: { month: string }) {
  return (
    <View className="flex-row items-center justify-between rounded-2xl bg-card p-1.5">
      <MonthButton icon={LeftFilled} label="Previous month" target={addMonths(month, -1)} />
      <Text className="font-semibold">{monthAndYear(month)}</Text>
      <MonthButton
        icon={RightFilled}
        label="Next month"
        target={addMonths(month, 1)}
        disabled={month >= currentMonth()}
      />
    </View>
  );
}

function MonthButton({
  icon,
  label,
  target,
  disabled = false,
}: {
  icon: MingCuteIcon;
  label: string;
  target: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      disabled={disabled}
      className={cn(
        'size-10 items-center justify-center rounded-full active:bg-muted',
        disabled && 'opacity-25',
      )}
      onPress={() => router.setParams({ month: target })}
    >
      <Icon as={icon} size={20} />
    </Pressable>
  );
}
