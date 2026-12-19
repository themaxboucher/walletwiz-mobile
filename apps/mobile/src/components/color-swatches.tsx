import { CheckFilled } from '@mingcute/react-native/core-filled';
import { CATEGORY_COLORS, type CategoryColor } from '@walletwiz/validators';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

/** The color palette in one row, with a check on the picked one. */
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
    <View className="flex-row justify-between">
      {CATEGORY_COLORS.map((option) => (
        <Pressable
          key={option}
          role="button"
          accessibilityLabel={option}
          accessibilityState={{ selected: option === value }}
          hitSlop={4}
          className="size-9 items-center justify-center rounded-full"
          style={{ backgroundColor: colorOf(option) }}
          onPress={() => {
            Haptics.selectionAsync();
            onChange(option);
          }}
        >
          {option === value ? <CheckFilled color={checkColor} size={18} /> : null}
        </Pressable>
      ))}
    </View>
  );
}
