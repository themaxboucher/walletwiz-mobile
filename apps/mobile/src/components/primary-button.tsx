import { ActivityIndicator } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useThemeColors } from '@/lib/use-theme-colors';
import { cn } from '@/lib/utils';

/**
 * The main action of a screen, with a spinner while it runs. Its label can say what's
 * missing while disabled, so that state is grey and readable instead of faded.
 */
export function PrimaryButton({
  label,
  loading = false,
  disabled = false,
  silent = false,
  onPress,
}: {
  label: string;
  loading?: boolean;
  disabled?: boolean;
  /** For an action that plays a haptic with its result, such as a save. */
  silent?: boolean;
  onPress: () => void;
}) {
  const { colors } = useThemeColors();
  return (
    <Button
      className={cn('h-[50px]', disabled && 'bg-muted opacity-100')}
      accessibilityLabel={label}
      disabled={disabled || loading}
      silent={silent}
      onPress={onPress}
    >
      {loading ? (
        <ActivityIndicator color={colors.primaryForeground} />
      ) : (
        <Text className={cn('text-[17px] font-semibold', disabled && 'text-muted-foreground')}>
          {label}
        </Text>
      )}
    </Button>
  );
}
