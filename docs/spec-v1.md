# WalletWiz Mobile — V1 Spec

Decisions agreed in the design interview on 2026-12-06. Items marked **(default)** were not discussed and are my pick; change them freely.

## Product scope

**Who:** you and your partner, distributed through TestFlight. Real auth and data isolation from day one, so going public later is not a rewrite.

**Relationship to the existing web app (`~/dev/walletwiz`, Next.js + Appwrite):** a fresh, mobile-first build with its own backend. Reuse the web app's green primary (`oklch(0.716 0.1739 155.45)`), category list and icon choices. Appwrite data is not migrated. The new Next.js server can become the web app later.

### In V1

- **Budgets.** One overall monthly budget, plus optional budgets on any category. Spending in unbudgeted categories still counts against the overall budget, and the app warns if the category budgets add up to more than it.
  - Budgets run by calendar month, with no rollover.
  - Expenses only: no income, no account balances.
  - One currency per user (CAD by default), and household members must match. Amounts are stored as integer cents.
- **Quick add.** An amount-first sheet that opens on the phone's number keypad: type the amount, tap a recent category chip and a recent store chip, then Save. The date defaults to today.
- **Receipt scanning** works for any store:
  - Capture uses the native document scanner, and long receipts can span several pages.
  - Your API sends the images to a vision model **through OpenRouter**. The model is set in config, so it's easy to swap.
  - The model returns store, date, items, discounts, tax and total as structured JSON, validated with Zod.
  - A **prefilled review screen** follows, saved with one tap. It warns when items + tax ≠ total.
  - Each item gets a cleaned name ("GV 2% MLK 4L" → "Milk 2% 4L") and a grocery sub-category (Produce, Dairy, Meat, Snacks…).
  - The whole receipt counts toward one budget category.
- **Grocery insights.** Top items, sub-categories, and spending by store, per month.
- **Household (exactly 2 people)**
  - **Sharing:** the household marks which categories are shared (Groceries by default), and both people see every transaction in them.
  - **Splitting:** each shared transaction defaults to 50/50, editable per transaction; receipts split as a whole. Your personal spending and budgets count **only your share**.
  - **Budgets:** each person keeps their **own** budget for shared categories; there is no combined household budget.
  - **Settling up:** a running balance shows who owes whom, and **Settle up** records a payback.
  - **Editing:** either partner can edit or delete shared transactions, and an "Edited by …" label shows who changed it last.
  - **Linking:** sharing starts on the link date; older transactions stay private.
  - **Unlinking:** you must settle the balance first. Each person keeps their own share of past shared transactions, so their history doesn't change, and neither can edit them anymore.
- **Offline:** online-first. The app opens from cached data, and receipts scanned offline queue on the phone and upload when you're back online.
- **Push notifications (minimal):**
  - your partner logged a shared expense
  - you reached 80% or 100% of a budget
  - a queued receipt finished processing
- **Theme:** light and dark, following the system setting, built from shared design tokens and modeled on Copilot's look.

### Not in V1

- bank sync (Plaid) and CSV import
- income and cash flow
- rollovers
- recurring expenses
- IOUs with people who don't use the app
- households of more than 2
- per-item splits
- sending individual receipt items to different budget categories
- multi-currency
- full offline-first sync
- AI text entry
- public App Store release (privacy policy, account deletion flow, billing)

## Stack

| Layer | Choice |
|---|---|
| Repo | pnpm + Turborepo monorepo (create-t3-turbo layout) |
| Mobile | Expo + Expo Router + TypeScript, **development builds via EAS** (not Expo Go, because of the scanner and native sign-in) |
| UI | NativeWind (Tailwind classes) + React Native Reusables (shadcn/ui port), Reanimated for motion, lucide icons |
| Charts **(default)** | victory-native (Skia) for smooth Copilot-style charts |
| API | tRPC served from a Next.js app on Vercel; client uses tRPC's TanStack Query integration |
| DB | PostgreSQL on Neon + Drizzle ORM and migrations |
| Auth | Better Auth (Drizzle adapter, Expo plugin): email/password + Sign in with Apple + Google from the start |
| Email **(default)** | Resend, for password reset and email verification |
| File storage **(default)** | Vercel Blob (private) for receipt images |
| AI | OpenRouter, model set by environment variable, structured JSON output validated with Zod; the model id and raw output are saved for each receipt |
| Push | expo-notifications + Expo push service |

```
walletwiz-mobile/
  apps/mobile        Expo app
  apps/server        Next.js: tRPC handler, Better Auth routes, receipt processing
  packages/api       tRPC routers (shared types with the app)
  packages/db        Drizzle schema, migrations, Neon client
  packages/validators Zod schemas shared by app and server
  tooling/           tsconfig, eslint, tailwind presets
```

## Data model sketch

- **Better Auth tables:** `user`, `session`, `account`, `verification`. Add `currency` and `displayName` to the user.
- `household` (starts_on); `household_member` (one household per user; both rows are deleted on unlinking); `household_invite` (user, code, expires_at; deleted once used)
- `category`: owned by a user. Holds name, icon, color, archived_at. A shared category is one category per person with the same `shared_id`, so names, budgets and history stay personal.
- `budget`: user, category (null means the overall budget), amount_cents, `effective_from` month. The budget for a month is the latest row at or before it, so editing a budget never rewrites past months.
- `store`: name, normalized name. Owned by a user. Suggestions come from the expenses you have a share in.
- `transaction`: paid_by user, household (if shared), store, `date` (a calendar **date**, not a timestamp, to avoid month-boundary timezone bugs), total_cents, note, receipt, created_by/updated_by, deleted_at
- `transaction_share`: transaction, user, their category, share_cents. Personal transactions have one row and shared ones have two.
  - **Your spending is the sum of your share rows.** This also keeps history intact after unlinking.
- `settlement`: household, paid_by, amount_cents, date. Balance = the partner's shares of what you paid, minus their shares of what they paid, adjusted by settlements.
- `receipt`: uploaded_by, image keys, status (`queued → processing → needs_review → saved | failed`), model, raw_output, subtotal/tax/total cents, raw store name
- `receipt_item`: receipt, raw_name, clean_name, sub_category, quantity, total cents
- `push_token`: session, Expo token. It belongs to a session so that signing out stops the notifications.
- `budget_alert`: user, category (null means the overall budget), month, amount_cents, percent (80 or 100). Remembers which alerts were sent, so each is sent once, or again if you change the budget.

**Receipt flow:**

1. The upload returns a receipt id immediately.
2. Extraction runs in the background on the server (Next.js `after()`), and the status moves to `needs_review`.
3. A push notification is sent. It isn't shown while the app is open, where Home already shows the receipt.
4. You confirm on the review screen, which creates the transaction and its shares.

**Tax and discounts:** an item's price is what was paid for it. "You saved" lines are ignored, since the printed price already includes them; a discount the receipt subtracts from an item lowers that item's price. Tax, fees and discounts on the whole receipt are stored at the receipt level. Budgets use the receipt total; item insights use pre-tax item prices.

## Screens (default)

Tabs: **Home** · **Transactions** · **＋** (Quick add / Scan) · **Groceries** · **Settings**

- **Home:** spending this month against the overall budget, category budget bars, a household balance card, and recent transactions.
- **Transactions:** a list filtered by month, category and store; a detail view with receipt items and split.
- **Groceries:** top items, sub-categories, and spending by store.
- **Settings:** budgets, categories, household (invite link or code, shared categories, settle up, unlink), account, theme.

## Accounts you'll need

- **Apple Developer Program**: needed for TestFlight and Sign in with Apple.
- **Expo (EAS)**: for builds.
- **Google Cloud project**: for the OAuth client IDs (iOS + web).
- **Neon, Vercel, OpenRouter and Resend.**

## Suggested build order

1. **Foundation.** Set up the monorepo, the Expo dev build running on your iPhone, NativeWind + Reusables with the green theme tokens, and Next.js + tRPC + Drizzle + Neon. Add Better Auth with email/password first, then Apple and Google.
2. **Core loop.** Categories (seeded from the web app's list), budgets, the quick-add sheet, the transaction list, and the Home dashboard.
3. **Receipts.** The scanner, Blob upload, OpenRouter extraction, the review screen, items and stores, and the offline upload queue.
4. **Grocery insights.**
5. **Household.** Invites, shared categories, shares, the balance, settle up, and unlinking.
6. **Push notifications, then the first TestFlight build** for you and your partner.
