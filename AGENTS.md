# WalletWiz

An iPhone budgeting app for one person or a couple: `apps/mobile` (Expo) and its API, `apps/server` (Next.js).

- Read [docs/overview.md](docs/overview.md) before changing how something works. It covers the features, the rules behind them, what's deliberately not built, and how things are done here.
- If your change makes something in it wrong, fix it in the same change. It describes the app as it is now, so leave out history and plans.
- `apps/mobile` and `apps/server` each have their own `AGENTS.md`. Read the one for the part you're working on.
- Before you finish, run `pnpm typecheck`, and `npx prettier --check` on the files you changed. There are no automated tests and no ESLint setup. Skip the `npx expo lint` that `apps/mobile/AGENTS.md` mentions, because it would install one.
- This repository is public. Keep keys, personal details and real receipts out of it.
