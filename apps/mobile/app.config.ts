import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist } from 'expo/config-plugins';

/**
 * `FREE_APPLE_ACCOUNT=1` makes a build that a free Apple account can install on your own
 * phones from Xcode. Apple doesn't let those apps use push notifications or Sign in with
 * Apple, and their bundle identifier has to be one nobody has registered.
 */
const isFreeAccount = process.env.FREE_APPLE_ACCOUNT === '1';

/** The app icon for each primary color except green, whose icon is in app.json. */
const colorIcons = ['Red', 'Orange', 'Yellow', 'Teal', 'Blue', 'Violet', 'Pink'].map((name) => ({
  name,
  ios: {
    light: `./assets/app-icons/${name}-light.png`,
    dark: `./assets/app-icons/${name}-dark.png`,
    tinted: './assets/app-icons/tinted.png',
  },
  android: { foregroundImage: `./assets/app-icons/${name}-light.png` },
}));

export default ({ config: appJson }: ConfigContext): ExpoConfig => {
  const config = {
    ...(appJson as ExpoConfig),
    plugins: [...(appJson.plugins ?? []), ['expo-alternate-app-icons', colorIcons]],
  } as ExpoConfig;
  if (!isFreeAccount) {
    return config;
  }
  return withoutPaidEntitlements({
    ...config,
    ios: {
      ...config.ios,
      bundleIdentifier: 'com.themaxboucher.walletwiz',
      usesAppleSignIn: false,
    },
    extra: { ...config.extra, pushNotifications: false },
  });
};

/** expo-notifications and expo-apple-authentication add these whenever they're installed. */
function withoutPaidEntitlements(config: ExpoConfig) {
  return withEntitlementsPlist(config, (plist) => {
    delete plist.modResults['aps-environment'];
    delete plist.modResults['com.apple.developer.applesignin'];
    return plist;
  });
}
