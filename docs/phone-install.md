# Install the app on a phone

For a free Apple account. The app stops opening after 7 days: repeat steps 3–5 to renew it.

## Once per phone

1. Plug the phone into the Mac, unlock it, and tap **Trust**.
2. Turn on Developer Mode: **Settings → Privacy & Security → Developer Mode** (at the bottom), then **Restart**. After it restarts, unlock it and tap **Turn On**.
   If the option is missing, open **Xcode → Window → Devices and Simulators** with the phone plugged in, then check again.

## Build and install

Run these from `apps/mobile`, with the phone plugged in and unlocked.

3. Set the build settings:

   ```bash
   export LANG=en_US.UTF-8 FREE_APPLE_ACCOUNT=1 EXPO_PUBLIC_API_URL=https://walletwiz-mobile.vercel.app
   ```

   If `ios/` is missing, or you changed native packages or `app.json`, also run `npx expo prebuild --platform ios --clean`.

4. Build. `<udid>` is the phone's `udid` from `xcrun devicectl device info details --device <identifier>`. `<team ID>` is next to "(Personal Team)" in **Xcode → Settings → Accounts**.

   ```bash
   xcodebuild -workspace ios/WalletWiz.xcworkspace -scheme WalletWiz -configuration Release -destination "id=<udid>" -derivedDataPath build -allowProvisioningUpdates DEVELOPMENT_TEAM=<team ID> CODE_SIGN_STYLE=Automatic build
   ```

5. Install. `<identifier>` comes from `xcrun devicectl list devices`.

   ```bash
   xcrun devicectl device install app --device <identifier> build/Build/Products/Release-iphoneos/WalletWiz.app
   ```

## First launch

6. On the phone, trust the developer: **Settings → General → VPN & Device Management**, tap your Apple Account under **Developer App**, then **Trust**. Until you do, the app shows "Untrusted Developer".
