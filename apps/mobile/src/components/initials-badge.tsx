import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Circle with a person's initials, empty until there's a name. */
export function InitialsBadge({ name, large }: { name: string; large?: boolean }) {
  return (
    <View
      className={cn(
        'items-center justify-center rounded-full bg-accent',
        large ? 'size-[72px]' : 'size-12',
      )}
    >
      <Text
        className={cn('font-semibold text-accent-foreground', large ? 'text-2xl' : 'text-lg')}
        maxFontSizeMultiplier={1.3}
      >
        {name ? initials(name) : ''}
      </Text>
    </View>
  );
}
