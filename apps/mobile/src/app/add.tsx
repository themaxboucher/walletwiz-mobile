import type { LucideIcon } from 'lucide-react-native';
import { PencilLine, ScanLine } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

// Quick add (keypad) and receipt scanning land in build steps 2 and 3.
export default function AddScreen() {
  return (
    <View className="flex-1 gap-5 bg-background px-5 pt-8">
      <Text className="text-2xl font-bold tracking-tight">Add expense</Text>
      <View className="gap-3">
        <Option
          icon={ScanLine}
          title="Scan a receipt"
          description="Store, items and total filled in for you"
        />
        <Option icon={PencilLine} title="Enter manually" description="Amount, category and store" />
      </View>
    </View>
  );
}

function Option({
  icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <View className="flex-row items-center gap-4 rounded-2xl border border-border bg-card p-4 opacity-60">
      <View className="size-11 items-center justify-center rounded-xl bg-accent">
        <Icon as={icon} size={22} className="text-accent-foreground" />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold">{title}</Text>
        <Text className="text-sm text-muted-foreground">{description}</Text>
      </View>
      <View className="rounded-full bg-muted px-2.5 py-1">
        <Text className="text-xs font-medium text-muted-foreground">Soon</Text>
      </View>
    </View>
  );
}
