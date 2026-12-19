import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';

import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { parseDate, relativeDay, toDateString } from '@/lib/dates';
import { useThemeColors } from '@/lib/use-theme-colors';

/** Picks a calendar date up to today, with the system's own date picker. */
export function DateField({
  value,
  onChange,
}: {
  value: string;
  onChange: (date: string) => void;
}) {
  const { scheme, colors } = useThemeColors();
  const picker = {
    value: parseDate(value),
    mode: 'date',
    maximumDate: new Date(),
    onValueChange: (_event: unknown, date: Date) => onChange(toDateString(date)),
  } as const;

  if (Platform.OS === 'ios') {
    return (
      <DateTimePicker
        {...picker}
        display="compact"
        themeVariant={scheme}
        accentColor={colors.primary}
        accessibilityLabel="Date"
      />
    );
  }
  return (
    <Pressable
      role="button"
      className="rounded-lg bg-muted px-3 py-1.5"
      onPress={() => DateTimePickerAndroid.open(picker)}
    >
      <Text>{relativeDay(value)}</Text>
    </Pressable>
  );
}
