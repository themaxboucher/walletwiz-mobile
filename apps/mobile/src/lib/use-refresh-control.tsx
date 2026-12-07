import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RefreshControl } from 'react-native';

import { useThemeColors } from './use-theme-colors';

/** Pull to refresh, because your partner can change things while the app is open. */
export function useRefreshControl() {
  const { colors } = useThemeColors();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  }

  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={refresh}
      tintColor={colors.mutedForeground}
    />
  );
}
