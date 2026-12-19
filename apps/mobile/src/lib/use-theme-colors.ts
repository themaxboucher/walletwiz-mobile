import { useColorScheme } from 'nativewind';
import { useMemo } from 'react';

import { useAppearance } from './appearance';
import { themeColors, type ColorScheme } from './theme';

/** Current color scheme ('light' | 'dark') and its plain color values. */
export function useThemeColors() {
  const { colorScheme } = useColorScheme();
  const { primaryColor } = useAppearance();
  const scheme: ColorScheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = useMemo(() => themeColors(primaryColor, scheme), [primaryColor, scheme]);
  return { scheme, colors };
}
