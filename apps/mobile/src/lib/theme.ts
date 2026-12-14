import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';

// Same values as the CSS variables in src/global.css, for places that need a
// plain color string (navigation, icons passed as props, status bar).
export const THEME = {
  light: {
    background: 'hsl(220 23% 97%)',
    foreground: 'hsl(222 22% 10%)',
    card: 'hsl(0 0% 100%)',
    cardForeground: 'hsl(222 22% 10%)',
    popover: 'hsl(0 0% 100%)',
    popoverForeground: 'hsl(222 22% 10%)',
    primary: 'hsl(153 95% 33%)',
    primaryForeground: 'hsl(0 0% 100%)',
    secondary: 'hsl(220 16% 94%)',
    secondaryForeground: 'hsl(222 22% 14%)',
    muted: 'hsl(220 16% 94%)',
    mutedForeground: 'hsl(220 9% 46%)',
    accent: 'hsl(152 60% 94%)',
    accentForeground: 'hsl(153 90% 24%)',
    destructive: 'hsl(0 78% 56%)',
    warning: 'hsl(36 92% 50%)',
    border: 'hsl(220 14% 90%)',
    input: 'hsl(220 14% 88%)',
    ring: 'hsl(153 95% 33%)',
    radius: '1rem',
  },
  dark: {
    background: 'hsl(216 18% 5%)',
    foreground: 'hsl(220 14% 96%)',
    card: 'hsl(220 13% 9%)',
    cardForeground: 'hsl(220 14% 96%)',
    popover: 'hsl(220 13% 10%)',
    popoverForeground: 'hsl(220 14% 96%)',
    primary: 'hsl(152 74% 47%)',
    primaryForeground: 'hsl(154 80% 8%)',
    secondary: 'hsl(220 11% 15%)',
    secondaryForeground: 'hsl(220 14% 96%)',
    muted: 'hsl(220 11% 14%)',
    mutedForeground: 'hsl(220 9% 62%)',
    accent: 'hsl(153 50% 14%)',
    accentForeground: 'hsl(152 74% 60%)',
    destructive: 'hsl(0 72% 60%)',
    warning: 'hsl(38 92% 56%)',
    border: 'hsl(220 10% 17%)',
    input: 'hsl(220 10% 20%)',
    ring: 'hsl(152 74% 47%)',
    radius: '1rem',
  },
} as const;

export type ColorScheme = keyof typeof THEME;

/** Matches `font-sans` in tailwind.config.js. */
export const FONT_FAMILY = 'Outfit';

const NAV_FONTS: Theme['fonts'] = {
  regular: { fontFamily: FONT_FAMILY, fontWeight: '400' },
  medium: { fontFamily: FONT_FAMILY, fontWeight: '500' },
  bold: { fontFamily: FONT_FAMILY, fontWeight: '600' },
  heavy: { fontFamily: FONT_FAMILY, fontWeight: '700' },
};

export const NAV_THEME: Record<ColorScheme, Theme> = {
  light: {
    ...DefaultTheme,
    fonts: NAV_FONTS,
    colors: {
      background: THEME.light.background,
      border: THEME.light.border,
      card: THEME.light.card,
      notification: THEME.light.destructive,
      primary: THEME.light.primary,
      text: THEME.light.foreground,
    },
  },
  dark: {
    ...DarkTheme,
    fonts: NAV_FONTS,
    colors: {
      background: THEME.dark.background,
      border: THEME.dark.border,
      card: THEME.dark.card,
      notification: THEME.dark.destructive,
      primary: THEME.dark.primary,
      text: THEME.dark.foreground,
    },
  },
};
