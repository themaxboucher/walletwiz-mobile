import { ActivityIndicator, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { errorMessage } from '@/lib/errors';
import { useThemeColors } from '@/lib/use-theme-colors';

export function ErrorBox({ message }: { message: string }) {
  return (
    <View role="alert" className="rounded-xl bg-destructive/10 px-4 py-3">
      <Text className="text-sm text-destructive">{message}</Text>
    </View>
  );
}

/** Stands in for content that hasn't loaded: a spinner, or the error with a retry. */
export function LoadingOrError({
  queries,
}: {
  queries: { error: unknown; refetch: () => unknown }[];
}) {
  const { colors } = useThemeColors();
  const failed = queries.filter((query) => query.error);
  if (failed.length === 0) {
    return (
      <View className="items-center py-16">
        <ActivityIndicator color={colors.mutedForeground} />
      </View>
    );
  }
  return (
    <View className="items-center gap-4 rounded-2xl bg-card px-6 py-10">
      <Text className="text-center text-muted-foreground">{errorMessage(failed[0]?.error)}</Text>
      <Button
        variant="secondary"
        className="rounded-xl"
        onPress={() => failed.forEach((query) => query.refetch())}
      >
        <Text className="font-semibold">Try again</Text>
      </Button>
    </View>
  );
}
