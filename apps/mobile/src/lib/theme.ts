import type { CategoryColor } from '@walletwiz/validators';
import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import { vars } from 'nativewind';

// Same values as the CSS variables in src/global.css, for places that need a
// plain color string (navigation, icons passed as props, status bar).
const THEME = {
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
    onTrack: 'hsl(153 95% 33%)',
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
    onTrack: 'hsl(152 74% 47%)',
    border: 'hsl(220 10% 17%)',
    input: 'hsl(220 10% 20%)',
    ring: 'hsl(152 74% 47%)',
    radius: '1rem',
  },
} as const;

export type ColorScheme = keyof typeof THEME;
export type ThemeColors = Record<keyof (typeof THEME)[ColorScheme], string>;

// The primary colors to pick from in Settings: the category colors in lib/categories.ts, as
// HSL channels. Green is missing because it stands for the app's own green, used above.
const PRIMARY_COLORS: Record<Exclude<CategoryColor, 'green'>, Record<ColorScheme, string>> = {
  red: { light: '358 75% 59%', dark: '358 86% 64%' },
  orange: { light: '28 92% 47%', dark: '24 80% 54%' },
  yellow: { light: '44 100% 36%', dark: '44 76% 45%' },
  teal: { light: '185 87% 33%', dark: '185 70% 41%' },
  blue: { light: '216 87% 56%', dark: '216 90% 63%' },
  violet: { light: '254 73% 63%', dark: '252 80% 70%' },
  pink: { light: '325 63% 56%', dark: '327 70% 63%' },
};

// On a budget meter these would look like nearly spent or over budget, so it stays green.
const WARNING_LIKE: CategoryColor[] = ['red', 'orange', 'yellow'];

/** The colors that differ from THEME with this primary color, as HSL channels. */
function primaryChannels(color: CategoryColor, scheme: ColorScheme): Partial<ThemeColors> {
  if (color === 'green') {
    return {};
  }
  const primary = PRIMARY_COLORS[color][scheme];
  const hue = primary.split(' ')[0];
  const tints =
    scheme === 'light'
      ? {
          primaryForeground: '0 0% 100%',
          accent: `${hue} 60% 94%`,
          accentForeground: `${hue} 90% 24%`,
        }
      : {
          primaryForeground: `${hue} 80% 8%`,
          accent: `${hue} 50% 14%`,
          accentForeground: `${hue} 80% 72%`,
        };
  return {
    primary,
    ring: primary,
    ...tints,
    ...(WARNING_LIKE.includes(color) ? {} : { onTrack: primary }),
  };
}

/** Plain color values for a primary color. */
export function themeColors(color: CategoryColor, scheme: ColorScheme): ThemeColors {
  const changed = Object.entries(primaryChannels(color, scheme));
  return {
    ...THEME[scheme],
    ...Object.fromEntries(changed.map(([name, channels]) => [name, `hsl(${channels})`])),
  };
}

/** The same colors as a style that sets the CSS variables for everything inside a view. */
export function themeVariables(color: CategoryColor, scheme: ColorScheme) {
  const changed = Object.entries(primaryChannels(color, scheme));
  return vars(Object.fromEntries(changed.map(([name, channels]) => [cssVariable(name), channels])));
}

/** `primaryForeground` is `--primary-foreground` in global.css. */
function cssVariable(name: string) {
  return `--${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

/** Matches `font-sans` in tailwind.config.js. */
export const FONT_FAMILY = 'Outfit';

const NAV_FONTS: Theme['fonts'] = {
  regular: { fontFamily: FONT_FAMILY, fontWeight: '400' },
  medium: { fontFamily: FONT_FAMILY, fontWeight: '500' },
  bold: { fontFamily: FONT_FAMILY, fontWeight: '600' },
  heavy: { fontFamily: FONT_FAMILY, fontWeight: '700' },
};

export function navigationTheme(scheme: ColorScheme, colors: ThemeColors): Theme {
  return {
    ...(scheme === 'dark' ? DarkTheme : DefaultTheme),
    fonts: NAV_FONTS,
    colors: {
      background: colors.background,
      border: colors.border,
      card: colors.card,
      notification: colors.destructive,
      primary: colors.primary,
      text: colors.foreground,
    },
  };
}
