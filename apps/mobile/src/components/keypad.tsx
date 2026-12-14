import { DeleteBackFilled } from '@mingcute/react-native/core-filled';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatEntry, type KeypadKey, pressKey } from '@/lib/amount-entry';
import { useCurrency } from '@/lib/use-currency';
import { cn } from '@/lib/utils';

const ROWS: KeypadKey[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'delete'],
];

const ACCESSIBILITY_LABELS: Partial<Record<KeypadKey, string>> = {
  '.': 'Decimal point',
  delete: 'Delete',
};

export function Keypad({
  entry,
  onChange,
}: {
  entry: string;
  onChange: (update: (entry: string) => string) => void;
}) {
  return (
    <View>
      {ROWS.map((row) => (
        <View key={row[0]} className="flex-row">
          {row.map((key) => (
            <Pressable
              key={key}
              role="button"
              accessibilityLabel={ACCESSIBILITY_LABELS[key] ?? key}
              className="h-[54px] flex-1 items-center justify-center rounded-2xl active:bg-muted"
              // Respond on touch-down so fast typing feels instant.
              onPressIn={() => {
                Haptics.selectionAsync();
                onChange((current) => pressKey(current, key));
              }}
              onLongPress={key === 'delete' ? () => onChange(() => '') : undefined}
            >
              {key === 'delete' ? (
                <Icon
                  as={DeleteBackFilled}
                  size={26}
                  className={cn(!entry && 'text-muted-foreground')}
                />
              ) : (
                <Text className="text-[26px] font-medium leading-8">{key}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

/** The big number above the keypad. */
export function AmountDisplay({ entry }: { entry: string }) {
  const currency = useCurrency();
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      accessibilityLabel={`Amount ${formatEntry(entry, currency)}`}
      className={cn(
        'text-center text-6xl font-bold tracking-tight',
        !entry && 'text-muted-foreground/50',
      )}
    >
      {formatEntry(entry, currency)}
    </Text>
  );
}
