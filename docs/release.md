# Releasing WalletWiz

The app on your phone talks to `apps/server`, so the server goes online first. Steps 1 and 2 are only needed once.

## 1. Put the server on Vercel

1. In Vercel, import the `walletwiz-mobile` repository as a **new project** and set its root directory to `apps/server`. Add these environment variables:

   | Name                           | Value                                                                                   |
   | ------------------------------ | --------------------------------------------------------------------------------------- |
   | `BETTER_AUTH_SECRET`           | A new one, not your local one: `openssl rand -base64 32`                                |
   | `BETTER_AUTH_URL`              | The server's address, such as `https://your-project.vercel.app`                         |
   | `OPENROUTER_API_KEY`           | A key with a **credit limit**. Anyone with the app can sign up and scan receipts on it. |
   | `ENABLE_EXPERIMENTAL_COREPACK` | `1`, so Vercel uses this repository's pnpm version                                      |

2. The first deployment fails, because there's no database yet. In the project's **Storage** tab, connect:
   - a **Neon** database, in the same region as the project's functions. Leave the custom prefix empty, so it adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
   - a **private Blob** store, for receipt photos.
3. Under **Domains**, check that the address matches `BETTER_AUTH_URL`. Then redeploy. Every production deployment updates the database tables before it goes live, and stops if that fails.
4. Open the address in a browser. You should see “WalletWiz API”.

Google and Apple sign-in stay hidden until their variables are set. `.env.example` explains where each one comes from.

## 2. Set up Expo and Apple

You need a free [Expo](https://expo.dev) account and the paid [Apple Developer Program](https://developer.apple.com/programs/). Run these in `apps/mobile`:

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest init
```

`init` adds the project's id to `app.json`. Commit that: without it, phones can't receive notifications.

Then tell the app where the server is:

```bash
npx eas-cli@latest env:set production --name EXPO_PUBLIC_API_URL --value https://your-project.vercel.app --visibility plaintext
```

The app can't start without this address. It's stored with Expo and not in `eas.json` because this repository is public.

For merchant logos, do the same with a free client ID from [Brandfetch](https://developers.brandfetch.com):

```bash
npx eas-cli@latest env:set production --name EXPO_PUBLIC_BRANDFETCH_CLIENT_ID --value <client ID> --visibility plaintext
```

## 3. Send a build to TestFlight

Commit your changes, then in `apps/mobile`:

```bash
npx eas-cli@latest build --platform ios --auto-submit
```

The first time, it asks you to sign in to Apple. Let it create the certificates, and answer **yes** to setting up push notifications. If Apple says the bundle identifier `com.walletwiz.app` is taken, choose another one in `app.json` and run it again.

Expo builds the app on its own Macs, so your Xcode version doesn't matter. When it's done, Apple checks the build for a few minutes before it shows up in TestFlight.

## 4. Add your partner

1. In [App Store Connect](https://appstoreconnect.apple.com), invite your partner under **Users and Access**. Give them the Marketing role; some others can't test builds.
2. Once they've accepted, open the app's **TestFlight** tab, create an internal group, and add both of you.
3. You each install Apple's TestFlight app and open WalletWiz from there.

Then check on your phones what can't be tested in the simulator: allow notifications, link your accounts, and add a grocery expense on one phone. The other should get a notification, and tapping it should open the expense, also when the app was closed.

## Every release after that

- **Server:** push to `main`.
- **App:** run the command from step 3. The build number goes up by itself.

Release the server first, and keep it working with the version that's still on your phones. A TestFlight build stops working after 90 days.

## Without a paid Apple account

A free Apple account can't use TestFlight, but it can put the app on your own phones straight from your Mac. That build leaves out push notifications and Sign in with Apple, which Apple only allows for paid accounts, and it uses its own bundle ID (see `apps/mobile/app.config.ts`). It stops opening after 7 days, and then you install it again the same way. Your data is on the server, so nothing is lost.

You need Xcode, signed in with your Apple Account under **Xcode → Settings → Accounts**, and the iOS platform installed under **Xcode → Settings → Components**.

### The first time on a phone

1. Connect the phone with a cable, unlock it, and tap **Trust**.
2. On the phone, turn on **Settings → Privacy & Security → Developer Mode**. The phone restarts.
3. After installing (below), go to **Settings → General → VPN & Device Management**, tap your Apple Account under Developer App, then **Trust**.

### Build and install

Merchant logos need `EXPO_PUBLIC_BRANDFETCH_CLIENT_ID` in `apps/mobile/.env`, which the build reads.

Run these from `apps/mobile`, with the phone connected and unlocked. Replace `<server URL>` with the server's production address, such as `https://your-project.vercel.app`.

```bash
export LANG=en_US.UTF-8 FREE_APPLE_ACCOUNT=1 EXPO_PUBLIC_API_URL=<server URL>
```

```bash
npx expo prebuild --platform ios --clean
```

```bash
xcrun devicectl list devices
```

That lists the phone; you need its hardware UDID for the next command, which `xcrun devicectl device info details --device <identifier>` shows as `udid`. Your team ID is the one next to "(Personal Team)" in Xcode's Accounts settings.

```bash
xcodebuild -workspace ios/WalletWiz.xcworkspace -scheme WalletWiz -configuration Release -destination "id=<udid>" -derivedDataPath build -allowProvisioningUpdates DEVELOPMENT_TEAM=<team ID> CODE_SIGN_STYLE=Automatic build
```

```bash
xcrun devicectl device install app --device <identifier> build/Build/Products/Release-iphoneos/WalletWiz.app
```

Keep `FREE_APPLE_ACCOUNT` unset for EAS and TestFlight builds. If `git status` shows the `ios` and `android` scripts in `package.json` changed afterward, that was prebuild: change them back.
