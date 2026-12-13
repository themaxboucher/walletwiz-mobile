import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist } from 'expo/config-plugins';

/**
 * `FREE_APPLE_ACCOUNT=1` makes a build that a free Apple account can install on your own
 * phones from Xcode. Apple doesn't let those apps use push notifications or Sign in with
 * Apple, and their bundle identifier has to be one nobody has registered.
 */
const isFreeAccount = process.env.FREE_APPLE_ACCOUNT === '1';

export default ({ config }: ConfigContext): ExpoConfig => {
  if (!isFreeAccount) {
    return config as ExpoConfig;
  }
  return withoutPaidEntitlements({
    ...(config as ExpoConfig),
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
