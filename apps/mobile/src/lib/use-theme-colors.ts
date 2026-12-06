import { useColorScheme } from 'nativewind';

import { THEME, type ColorScheme } from './theme';

/** Current color scheme ('light' | 'dark') and its plain color values. */
export function useThemeColors() {
  const { colorScheme } = useColorScheme();
  const scheme: ColorScheme = colorScheme === 'dark' ? 'dark' : 'light';
  return { scheme, colors: THEME[scheme] };
}
