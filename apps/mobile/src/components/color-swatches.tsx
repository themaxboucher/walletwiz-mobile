import { CheckFilled } from '@mingcute/react-native/core-filled';
import { CATEGORY_COLORS, type CategoryColor } from '@walletwiz/validators';
import { View } from 'react-native';

import { Pressable } from '@/components/ui/pressable';

/** The color palette in one row, with a check on the picked one. Shrinks on narrow screens. */
export function ColorSwatches({
  value,
  colorOf,
  checkColor = 'white',
  onChange,
}: {
  value: CategoryColor;
  colorOf: (option: CategoryColor) => string;
  checkColor?: string;
  onChange: (value: CategoryColor) => void;
}) {
  return (
    <View className="flex-row justify-between gap-1.5">
      {CATEGORY_COLORS.map((option) => (
        <Pressable
          key={option}
          role="button"
          accessibilityLabel={option}
          accessibilityState={{ selected: option === value }}
          hitSlop={4}
          className="aspect-square max-w-9 flex-1 items-center justify-center rounded-full"
          style={{ backgroundColor: colorOf(option) }}
          onPress={() => onChange(option)}
        >
          {option === value ? <CheckFilled color={checkColor} size={18} /> : null}
        </Pressable>
      ))}
    </View>
  );
}
