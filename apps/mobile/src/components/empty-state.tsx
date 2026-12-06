import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <View className="items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-10">
      <View className="size-12 items-center justify-center rounded-full bg-accent">
        <Icon as={icon} size={22} className="text-accent-foreground" />
      </View>
      <Text className="text-base font-semibold">{title}</Text>
      <Text className="text-center text-sm leading-5 text-muted-foreground">{description}</Text>
    </View>
  );
}
