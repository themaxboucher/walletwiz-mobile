import type { CategoryColor } from '@walletwiz/validators';
import {
  getAppIconName,
  setAlternateAppIcon,
  supportsAlternateIcons,
} from 'expo-alternate-app-icons';

let wantedIcon: string | null = null;
let lastChange = Promise.resolve();

/** Matches the home screen icon to a primary color. iOS tells the user each time it changes. */
export function changeAppIcon(color: CategoryColor) {
  wantedIcon = iconNameFor(color);
  // iOS refuses a change while it's still making the last one.
  lastChange = lastChange.then(applyWantedIcon);
}

async function applyWantedIcon() {
  if (!supportsAlternateIcons || wantedIcon === getAppIconName()) {
    return;
  }
  try {
    await setAlternateAppIcon(wantedIcon);
  } catch (error) {
    console.log('The app icon can’t be changed:', error);
  }
}

/** The name in app.config.ts. Green is the app's normal icon, which has no name. */
function iconNameFor(color: CategoryColor) {
  return color === 'green' ? null : color.charAt(0).toUpperCase() + color.slice(1);
}
