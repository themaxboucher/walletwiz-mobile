// How the app looks, picked in Settings. It's kept on this phone, not in the account, and
// read before the first screen shows, so the app never opens in the wrong colors.
import { CATEGORY_COLORS, type CategoryColor } from '@walletwiz/validators';
import { File, Paths } from 'expo-file-system';
import { colorScheme } from 'nativewind';
import { useSyncExternalStore } from 'react';

import { changeAppIcon } from './app-icon';

const THEME_MODES = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export interface Appearance {
  mode: ThemeMode;
  primaryColor: CategoryColor;
}

const file = new File(Paths.document, 'appearance.json');
const listeners = new Set<() => void>();

let appearance = readAppearance();
colorScheme.set(appearance.mode);

export function useAppearance() {
  return useSyncExternalStore(subscribe, () => appearance);
}

export function changeAppearance(changes: Partial<Appearance>) {
  appearance = { ...appearance, ...changes };
  if (changes.mode) {
    colorScheme.set(changes.mode);
  }
  listeners.forEach((listener) => listener());

  try {
    file.writeSync(JSON.stringify(appearance));
  } catch (error) {
    console.log('The appearance only lasts until the app closes:', error);
  }

  if (changes.primaryColor) {
    changeAppIcon(changes.primaryColor);
  }
}

function readAppearance(): Appearance {
  const saved = readFile();
  return {
    mode: THEME_MODES.find((mode) => mode === saved?.mode) ?? 'system',
    primaryColor: CATEGORY_COLORS.find((color) => color === saved?.primaryColor) ?? 'green',
  };
}

function readFile(): Partial<Appearance> | null {
  try {
    return file.exists ? JSON.parse(file.textSync()) : null;
  } catch (error) {
    console.log('The saved appearance can’t be read:', error);
    return null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
