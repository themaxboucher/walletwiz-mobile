import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** A small switch between two or three options. */
export function Segments<Value>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: Value }[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  return (
    <View className="shrink flex-row rounded-lg bg-muted p-0.5">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.label}
            role="button"
            accessibilityState={{ selected }}
            hitSlop={{ top: 8, bottom: 8 }}
            className={cn(
              'h-8 min-w-16 shrink items-center justify-center rounded-md px-3',
              // No shadow: NativeWind can't add one to a view that's already on screen.
              selected && 'bg-card dark:bg-border',
            )}
            onPress={() => {
              Haptics.selectionAsync();
              onChange(option.value);
            }}
          >
            <Text
              numberOfLines={1}
              className={cn('text-sm font-medium', !selected && 'text-muted-foreground')}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
