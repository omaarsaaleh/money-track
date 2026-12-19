# Architecture

How the code is organised and why. For what the app does, see [PRODUCT.md](PRODUCT.md).

Status: `src/core` has its first version. `src/web` and the Dexie storage do not exist yet.

## The main idea

Logic and frontend are separate. The logic does not know the frontend exists.

- `src/core` holds the rules, actions and storage. Plain TypeScript, no React.
- `src/web` holds everything on screen. React only.

## Folders

```
src/
  core/
    domain/           Types and rules: money, months, totals, filters
    services/         Actions: addEntry, refundEntry, repeatEntry, exportData
    storage/
      repository.ts   The storage contract
      memory.ts       In-memory storage, used by tests
      dexie/          On-device storage, used now
  web/
    app/              App shell, tabs, routes
    features/         add-entry, history, overview, settings
    hooks/            The bridge to core: useEntries, useMonthSummary
    ui/               Shared components: Button, Amount, Field, Chip, Sheet
    styles/           tokens.css
```

| Folder | Does | Does not |
|---|---|---|
| `core/domain` | Calculates | Save, load or read the clock |
| `core/services` | Validates and carries out actions | Know which database is used |
| `core/storage` | Saves and loads | Contain business rules |
| `web/hooks` | Connects screens to core | Contain layout |
| `web/features` | Builds screens | Calculate totals or save data |
| `web/ui` | Provides shared components | Know about entries or money rules |

## Import rules

ESLint enforces rules 1 to 4. Rules 5 and 6 will be added with `src/web`.

1. `core` never imports from `web`, and never imports React.
2. `domain` imports nothing from `services` or `storage`.
3. `services` use the contract in `repository.ts`, never Dexie directly.
4. Only `core/storage/dexie` imports Dexie.
5. Only `web/hooks` imports `core` code. Other `web` folders may import `core` types.
6. A feature never imports another feature. Shared parts move to `web/ui` or `web/hooks`.

The app shell in `web/app` is the one exception to rule 5. It creates the Dexie storage at startup and hands it to the services.

## Example: saving an entry

1. The Add screen collects the form and calls a hook.
2. The hook calls `addEntry` in `services`.
3. `addEntry` checks the amount and adds the ID, default date and timestamps.
4. Storage saves the entry.
5. Hooks that read entries update, so History and Overview refresh.

## The entry record

```ts
type Entry = {
  id: string
  type: 'spending' | 'income'
  amount: number          // smallest unit: 125.50 EGP is 12550
  currency: string        // 'EGP'
  amountInMain: number    // cost in the main currency, used for totals
  date: string            // '2026-12-19'
  categoryId?: string
  merchant?: string
  via?: string
  paymentMethodId?: string
  note?: string
  refundedAt?: string
  createdAt: string
  updatedAt: string
  deletedAt?: string      // hidden, not erased
}
```

### Data rules

- **Money is a whole number** in the currency's smallest unit. This avoids rounding errors. Some currencies have 0 or 3 decimals, so never assume 100.
- **Dates are plain text** (`YYYY-MM-DD`) in local time. This stops entries from moving to another day.
- **Timestamps** (`createdAt`, `updatedAt`, `refundedAt`, `deletedAt`) are UTC.
- **Totals use `amountInMain`** and skip deleted and refunded entries.
- **Deleting sets `deletedAt`.** Records are not erased.
- **IDs are UUIDs** created on the device.

## Adding cloud sync later

Sync goes behind the contract in `repository.ts`. IDs, timestamps and `deletedAt` exist so that changes can be merged between devices. Screens should need little change beyond a login and a sync status.

## Hosting

The app must run on any static host, such as Cloudflare Pages, Vercel, Netlify or GitHub Pages.

- The build produces plain files in `dist/`. Hosting means serving that folder over HTTPS.
- No host-specific functions, storage, analytics or packages in `src`.
- Routes use the URL hash (`/#/history`), so no host needs redirect rules.
- Checks run in GitHub Actions, not in the host's build system.
- If a host needs its own config file, it stays in the repo root and the app works without it.

**Switching hosts can hide the data.** The browser ties stored entries to the web address. Use a custom domain from the start, so the address stays the same when the host changes. Without one, export before switching and import at the new address.

## Tools

| Need | Choice |
|---|---|
| Build | Vite, TypeScript 6 in strict mode (typescript-eslint does not support 7 yet) |
| Screens | React, Tailwind |
| Tabs and routes | React Router, hash routes |
| Storage | Dexie (IndexedDB) |
| Live updates | Dexie live queries, exposed through hooks |
| Offline and install | `vite-plugin-pwa` |
| Tests | Vitest |
| Code checks | ESLint, Prettier |

Charts are drawn by hand in SVG or HTML. No state library and no chart library until there is a clear need.

## Tests

Tests sit next to the code they cover. Run `npm test`, or `npm run check` for everything. GitHub runs the same checks on pull requests and on `main`.

- Every rule in `core/domain` has tests, above all totals, months and money.
- Services are tested with an in-memory version of the storage contract.
- Export followed by import must give back the same data.

## Avoid

- Separate packages or a separate backend.
- Interfaces for things with only one version. Storage is the exception, because it is planned to change.

## Open decision

- **Changing the main currency:** the proposal is to lock it once entries exist. Otherwise `amountInMain` in old entries would be wrong.
