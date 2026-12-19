import { RightFilled } from '@mingcute/react-native/core-filled';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Icon, type MingCuteIcon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

/** One row in a card: something on the left, a label, a value and maybe a chevron. */
export function ListRow({
  leading,
  label,
  value,
  onPress,
}: {
  leading: ReactNode;
  label: string;
  value?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      className="min-h-[52px] flex-row items-center gap-3 px-4 py-2.5 active:opacity-60"
      onPress={onPress}
    >
      {leading}
      <Text numberOfLines={1} className="flex-1 font-medium">
        {label}
      </Text>
      {value ? <Text className="text-muted-foreground">{value}</Text> : null}
      {onPress ? <Icon as={RightFilled} size={18} className="text-muted-foreground" /> : null}
    </Pressable>
  );
}

export function RowIcon({ icon }: { icon: MingCuteIcon }) {
  return (
    <View className="size-7 items-center justify-center rounded-lg bg-muted">
      <Icon as={icon} size={16} className="text-muted-foreground" />
    </View>
  );
}

/** Last row of a shortened list. */
export function ShowMoreRow({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <Pressable
      role="button"
      className="h-12 items-center justify-center active:opacity-60"
      onPress={onPress}
    >
      <Text className="font-semibold text-primary">{`Show ${count} more`}</Text>
    </Pressable>
  );
}

/** One row in a form: an icon, then the field. */
export function FieldRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <View className="h-12 flex-row items-center gap-3 px-4">
      {icon}
      {children}
    </View>
  );
}

/** Line between rows, starting under the label. */
export function RowDivider() {
  return <View className="ml-14 h-px bg-border" />;
}
