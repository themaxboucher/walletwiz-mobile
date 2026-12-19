# WalletWiz

WalletWiz is an iPhone app for keeping your spending within monthly budgets, alone or with a partner. You add an expense in a few taps or photograph its receipt, and you can split any expense with your partner.

This document describes the app as it is now: what it does, the rules behind it, and how it's built. If a change makes something here wrong, fix it in the same change. The code has the details, so this only covers what's hard to see from a single file.

See also [release.md](release.md) (server setup, TestFlight, releases) and [phone-install.md](phone-install.md) (installing from a Mac with a free Apple account).

## What it does

### Accounts

- You sign in with email and password. Google and Apple buttons appear once the server has their credentials.
- You can change your name by tapping it in Settings. Your partner sees the new one everywhere, also on past expenses.
- The server sends no email, so there's no address verification and no password reset.
- Everyone starts with the same default categories and uses CAD. Each user has a currency, but the app can't change it.

### Expenses

- The ＋ tab opens a sheet that starts with the amount, then category and merchant chips, sharing, date and note. Recently used categories come first, and a merchant you've used before brings the category you last used there.
- Amounts are typed on the iPhone's number pad and have no cursor or selection: digits slide in at the end. Tapping an amount that's already there dims it. A digit then starts over, and delete takes off the last digit. A key that can't be used, such as a third decimal, gives a small shake.
- The app only tracks expenses: no income and no account balances.
- The Transactions tab shows one month, grouped by day. You can search by merchant, category and note, and filter by category or to shared expenses only.
- Deleting an expense hides it everywhere (`deleted_at`). The app can't bring it back.

### Merchants

A merchant is wherever an expense was paid: a shop, a gym, a subscription.

- Tapping the merchant of an expense opens a search through your own merchants, then through Brandfetch's brands. You can also use any name you type.
- A merchant with a logo shows it, with the category's icon on its corner in transaction rows. Without one, rows show the category's icon alone.
- The logo belongs to the merchant, not to an expense, so picking a brand gives all its past expenses the logo too. Two names are the same merchant when they only differ by case or spaces.
- Merchants, in Settings, lists the ones you've added. You can rename them, change their logo or remove it. A name you already use is refused, and merchants can't be merged.
- Each person has their own. On a shared expense you see the name your partner gave it, with your own logo if you have a merchant with that name, or else theirs.

### Budgets

- There's one monthly budget for everything, plus an optional budget per category. Spending in categories without a budget still counts toward the monthly one, and the app warns you if the category budgets add up to more than it.
- Budgets run by calendar month and don't roll over.
- Changing a budget applies from the current month on. Earlier months keep the one they had.
- Home shows the month's running total against an even pace to the budget.

### Categories

- Each person has their own. You can rename them, change their icon and color, and archive them.
- Archiving hides a category from new expenses and ends its budget from that month on. Past expenses keep it, and creating a category with the same name brings it back.
- The Groceries tab counts categories marked `is_groceries`, not ones with that name. The mark is set when a category is named "Groceries" and stays if it's renamed.

### Receipts

- You take or choose up to 5 photos per receipt. They wait in a queue on the phone until the server has them, so scanning works without a connection. Until it's saved as an expense, a receipt is listed on Home.
- A vision model reads the merchant, its website, the date, items, tax, discounts and total. The website gives a new merchant its logo; one that already has a logo keeps it. You then check the result in a form and save it as an expense. The form warns you when the items don't add up to the total.
- A receipt that can't be read can be tried again or filled in by hand.
- The whole receipt goes in one category and is split as a whole. Each item also gets a readable name and a kind, such as Produce or Dairy & Eggs. Items you've saved before keep the name and kind you gave them.
- **Discounts:** "You saved" lines are ignored, because the printed prices already include them. A discount the receipt subtracts from an item lowers that item's price. Tax, fees and discounts on the whole receipt are stored on the receipt.

### Groceries

For one month: what you spent, spending by kind of item, top items, and spending by store, which is the expense's merchant. Amounts are your share only. Totals by store come from every grocery expense. Items come from scanned receipts, and their prices are before tax.

### Household

A household is two linked people. One makes an invite code, which works once and for 7 days, and the other enters it or opens its link. Both must use the same currency.

- **Sharing** is set on each expense, whatever its category. Both people see a shared expense, along with its receipt photos and items. Everything else stays private.
- **Defaults:** each person picks the categories where **their own** new expenses start out shared. Linking turns this on for both people's groceries. Changing the category of a saved expense never changes whether it's shared.
- **Older expenses** stay private when you link. You can share them one at a time; they keep their date and count toward the balance like any other.
- **Splitting** is 50/50 unless you enter your own share. Your spending, budgets and groceries count only your share, and there's no combined household budget.
- **Paid by partner:** an expense your partner paid for has to be shared. Only whoever paid can make a shared expense private again, and the other person isn't notified.
- **Editing:** either person can edit or delete a shared expense. It shows who changed it last.
- **Partner's category:** their half goes where they last had an expense you added in that category, then to their category with the same name (or their groceries one, for groceries), then to a new copy of yours. They can move their half without moving yours.
- **Balance:** your partner's share of what you paid, minus your share of what they paid, adjusted by payments. Settling up only records a payment, in full or in part. Either person can delete one.
- **Unlinking** needs a balance of zero. Each person keeps their share of past expenses, but neither can change those anymore, even if they link again. It also turns off both people's defaults.

### Notifications

- Your partner added an expense you share, or shared one they had already saved.
- You've used 80% or 100% of the monthly budget or a category's. Each is sent once, and again only if the budget changes. Only the current month counts.
- A receipt has been read, or couldn't be. This one doesn't show while the app is open.

The app asks for permission when there's something to hear about (after a scan, after setting a budget, or on the page of a linked household), never at launch. Builds for a free Apple account can't receive notifications or use Apple sign-in.

### Appearance

- In Settings you pick a theme (the phone's, light or dark) and a primary color. Both are kept on the phone, not in your account: they stay when you sign out, and another phone starts with the defaults.
- The colors are the ones categories use, except that green is the app's own green, which is the default.
- The logo and the home screen icon follow the primary color. iOS shows its own message each time the icon changes, which the app can't turn off. Each icon has a light and a dark version, and iOS picks one from the phone's Home Screen settings, not from the app's theme. The launch screen is part of the build, so its logo is always green.
- Budget meters use the primary color too, whichever it is, and turn red only when you've spent more than the budget.

### Haptics

- Rows, tabs, links and choices give a faint tick, and buttons a light tap. Dragging across the spending chart ticks at each day.
- Saving gives the success haptic once the server has it, never at the press, so the save button itself is silent. Success also plays when a receipt you have open has been read.
- A question before removing something gives a warning, and a light tap follows once it's gone. Anything that fails gives an error.
- There's no setting for it. iOS adds its own haptics to switches and pickers, and turns all of them off in Low Power Mode or when System Haptics is off.

### Without a connection

Only scanning and changing the appearance work. Everything else comes from the server. Between launches, the app keeps only your sign-in, the appearance, the receipt queue, copies of receipt photos, and logos for up to a day.

## Not built

Don't assume these exist, and don't add them as part of something else:

- bank sync and CSV import
- income, account balances, rollovers and recurring expenses
- more than two people in a household, or IOUs with people who don't use the app
- splitting a receipt by item, or sending its items to different categories
- more than one currency per person, or a way to change it
- password reset, email verification and account deletion
- a web version (`apps/server` is only the API) or an Android release. `app.json` has Android settings, but only iOS is released.

## How it's built

| Part                  | What's in it                                                                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `apps/mobile`         | The app: Expo, Expo Router, NativeWind (Tailwind classes), React Native Reusables (a shadcn/ui port) and TanStack Query |
| `apps/server`         | Next.js on Vercel. Only API routes: `/api/trpc`, `/api/auth` and `/api/receipts` (photo upload and download)            |
| `packages/api`        | tRPC routers and the rules behind them, notifications, and receipt reading                                              |
| `packages/auth`       | Better Auth setup                                                                                                       |
| `packages/db`         | Drizzle schema and migrations. Postgres, hosted on Neon                                                                 |
| `packages/validators` | Zod schemas, limits, category lists and text formatting that the app and server share                                   |
| `patches`             | A fix to `expo-modules-jsi`, so it compiles with the Swift version in Xcode 26.3                                        |

It's a pnpm and Turborepo monorepo. Shared dependency versions are in the catalog in `pnpm-workspace.yaml`. Packages export TypeScript source, so they have no build step. The app imports only types from `packages/api`.

### Where to look

| For                              | Start at                                                                                       |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| Creating and splitting expenses  | `packages/api/src/lib/expenses.ts`, `apps/mobile/src/components/split-fields.tsx`              |
| The partner's category           | `packages/api/src/lib/partner-categories.ts`                                                   |
| Balance and locking              | `packages/api/src/lib/household.ts`                                                            |
| Linking, settling up, unlinking  | `packages/api/src/routers/household.ts`                                                        |
| Receipt prompt and model output  | `packages/api/src/receipts/read-receipt.ts`                                                    |
| Receipt states, retries, storage | `packages/api/src/receipts/service.ts`, `apps/server/src/receipts/index.ts`                    |
| Upload queue on the phone        | `apps/mobile/src/lib/receipt-queue.ts`                                                         |
| Notifications                    | `packages/api/src/notifications/expense.ts`, `apps/mobile/src/lib/notifications.ts`            |
| Expense and receipt forms        | `apps/mobile/src/components/expense-fields.tsx`, `apps/mobile/src/components/receipt-form.tsx` |
| Screens and who can open them    | `apps/mobile/src/app/_layout.tsx`                                                              |
| Merchants and their logos        | `packages/api/src/lib/merchants.ts`, `apps/mobile/src/lib/brandfetch.ts`                       |
| Colors and fonts                 | `apps/mobile/src/global.css`, `apps/mobile/src/lib/theme.ts`, `apps/mobile/tailwind.config.js` |
| Theme and primary color settings | `apps/mobile/src/lib/appearance.ts`, `apps/mobile/src/lib/app-icon.ts`                         |
| Server environment variables     | `apps/server/src/env.ts`, `.env.example`                                                       |

### Data

The schema in `packages/db/src/schema` is commented. What matters most:

- **`transaction_share` is what each person spent**, and in which of their categories. A private expense has one row and a shared one has two. "What I spent" is always the sum of my share rows, never `transaction.total_cents`. This also keeps history intact after unlinking.
- `transaction.household_id` is set while an expense is shared. The `household` row stays after unlinking, because past expenses point to it. `household_member` holds only people who are linked now.
- `category.starts_shared` is the personal default for new expenses. It says nothing about the ones already there.
- `budget` has a row for each change. A month's budget is the latest row at or before it, and a null amount means it was removed.
- `receipt` keeps what the model read, along with the model's name and raw answer. Once it's saved, the linked transaction and the `receipt_item` rows hold what the user confirmed.
- `merchant.domain` is the website of its brand, such as `costco.com`. It's all that's saved from Brandfetch, and the app makes the logo's address from it.
- `push_token` belongs to a session, so signing out stops a phone's notifications.

### How a receipt is read

1. The phone picks the receipt's id, so uploading again after a lost answer can't create a second one. Its queue shows `uploading`, `waiting` or `rejected`.
2. The server stores the photos, answers, and then reads them in the background: `processing`, then `needs_review` or `failed`. Reading that takes too long counts as failed.
3. Saving the form creates the expense and sets the receipt to `saved`.

The model is called through OpenRouter, only with providers that don't keep the photos, and set with `OPENROUTER_MODEL`. Without `OPENROUTER_API_KEY`, receipts have to be filled in by hand. Photos go to a private Vercel Blob store, or to `apps/server/.data` when running locally.

### Where logos come from

The app loads logos and searches brands straight from [Brandfetch](https://docs.brandfetch.com), with `EXPO_PUBLIC_BRANDFETCH_CLIENT_ID`. Both are free up to a monthly limit and need no API key, so don't use the paid Brand API for this. Their terms rule out loading logos through our server, storing them, or keeping search results.

Both count requests, so logos always have the same size in their address, which lets the phone keep each one for a day, and a search waits for a pause in typing. Brandfetch sees what you search for and which logos you load, but nothing else about an expense. Without a client ID the app works the same, but shows no logos and finds no brands.

## How things are done

### Money and dates

- Money is always integer cents. Show it with `formatMoney`.
- Expense dates are calendar dates (`YYYY-MM-DD`) in the phone's timezone, never timestamps, so an expense can't change month with the timezone. Use `apps/mobile/src/lib/dates.ts`, and never `toISOString()` for these. The server doesn't know the user's timezone, so the app sends "today" when it matters.

### Server

- Use `protectedProcedure`, and check that whatever an input id points to belongs to the user. Read expenses through `selectExpenses`, which only returns ones the user has a share in.
- Anything that changes shared expenses or payments runs in a database transaction that locks the household first (`lockHousehold` or `requireHousehold`). The two people then take turns, and the balance can't change halfway.
- The app shows an error's message only for `NOT_FOUND` and `CONFLICT`, so write those messages for the user. Every other code shows a general "Something went wrong".
- Send notifications and do other slow work with `ctx.runInBackground`, after the response.

### App

- Any successful mutation refreshes every query (`apps/mobile/src/lib/trpc.tsx`), so don't invalidate them one by one.
- Register a new screen inside the signed-in `Stack.Protected` in `apps/mobile/src/app/_layout.tsx`. Otherwise it opens without signing in. Tabs and pushed pages use `Screen`, and sheets use `ModalScreen`.
- The month and filters are route params, and tabs remember theirs. Pass all of them when opening Transactions from another screen, with `''` to clear one.
- Import `Pressable` from `components/ui/pressable.tsx`, not from React Native: it and `Button` come with their haptic. Give them `silent` when the press leads straight to another one, such as a save or a question. Play others through `lib/haptics.ts`, and ask before removing something with `confirmRemoval`. A failed mutation already plays the error haptic (`lib/trpc.tsx`).
- Use `AmountInput` or `MoneyInput` (`components/money-input.tsx`) to enter an amount. An invisible text field takes the keys, and `AnimatedAmount` draws the amount.
- Show the main amount of a card or screen with `BigAmount`, which has the same small raised currency symbol as `AmountInput`. Smaller amounts are plain text.
- Use color classes such as `bg-card` and `text-muted-foreground`, which handle light, dark and the primary color. Where a plain color string is needed, take it from `useThemeColors`. A text field also needs `selection:text-primary`, or its cursor and selected text stay iOS blue. A new or changed color goes in both `global.css` and `lib/theme.ts`.
- `assets/app-icons` has `icon.png` redrawn in the light and dark shade of each primary color. The light ones have a soft gradient behind the logo. The dark ones are transparent, because iOS adds a dark gradient itself, and `tinted.png` is shared by all. Adding or changing a primary color means new icons there, listed in `app.config.ts`.
- Show a merchant with `MerchantLogo`, which falls back to another icon while the logo loads or if there isn't one.
- Icons are MingCute, filled style, from `@mingcute/react-native/core-filled`. Category icons are stored under Lucide names and mapped in `apps/mobile/src/lib/categories.ts`.
- A save button says what's missing while it's disabled ("Pick a category"), and stays busy after it succeeds so a second tap can't save twice. `LoadingOrError` covers loading and failed queries.
- The interface says "expense" where the code says `transaction`. Text is short, in plain words, and calls the partner by first name.
- A new native package or a change to `app.json` needs a new build of the app, not just a reload.

### Database changes

Change the schema, run `pnpm db:generate`, read the SQL it writes, and add any data changes to it by hand. Then run `pnpm db:migrate`. A production deployment runs new migrations before its server goes live, so for a few minutes the old server runs on the new tables. If it still reads a column you dropped or renamed, the app shows errors until the new one is live.

### Older versions of the app

Phones keep an older build for days or weeks after the server changes, so the server has to keep working with it. Add fields instead of renaming or removing them, and make new inputs optional. These are only there for older builds and can go once the phones are updated:

- `isShared` in `category.list`, now `startsShared`
- `discountCents` on the items in `receipt.byId`, always 0
- `storeName` wherever there's a `merchantName`, and `store.list`, now `merchant.list`

The name of `household.setShared` is also from before: it now sets your own default for a category.

## Running it locally

1. Copy `.env.example` to `.env` and fill in the database address and auth secret. The rest is optional.
2. `pnpm install`, then `pnpm db:migrate`.
3. Optional: to see logos, put a free client ID from [Brandfetch](https://developers.brandfetch.com) in `apps/mobile/.env` as `EXPO_PUBLIC_BRANDFETCH_CLIENT_ID`.
4. `pnpm dev:server` starts the API on port 3000, and `pnpm dev:mobile` starts Expo. The app finds the server on the same machine by itself.
5. To put the app on a simulator the first time, or after a native change, run `npx expo run:ios` in `apps/mobile`. If that changes the `ios` and `android` scripts in `package.json`, change them back.

Check your work with `pnpm typecheck`, and run `npx prettier --check` on the files you changed. There are no automated tests and no ESLint setup, so try changes in the app too.
