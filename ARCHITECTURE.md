# Architecture

How the code is organised and why. For what the app does, see [PRODUCT.md](PRODUCT.md). For how it looks, see [DESIGN.md](DESIGN.md).

Status: version 1 is built. It has not been used on a real phone yet.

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
    testing.tsx       Helpers shared by the screen tests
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

ESLint enforces these.

1. `core` never imports from `web`, and never imports React.
2. `domain` imports nothing from `services` or `storage`.
3. `services` use the contract in `repository.ts`, never Dexie directly.
4. Only `core/storage/dexie` imports Dexie.
5. Only `web/hooks` imports `core` code. Other `web` folders may import `core` types.
6. A feature never imports another feature. Shared parts move to `web/ui` or `web/hooks`.

There are two exceptions to rule 5. The app shell in `web/app` creates the Dexie storage at startup and hands it to the services. `web/testing.tsx` gives screen tests the in-memory storage.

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
- **The main currency is locked once any entry exists.** Otherwise `amountInMain` in old entries would be wrong.
- **Deleting sets `deletedAt`.** Records are not erased. This includes categories in settings, so an import cannot bring a deleted one back. Deleting a category clears it from its entries in the same step, and an import clears it from any entry that still uses it.
- **IDs are UUIDs** created on the device.
- **Changes happen in one step.** Storage reads and writes a record together through `update`, so two quick actions never undo each other.
- **`updatedAt` always moves forward**, even if the phone's clock moves back.
- **Merchant and Via ignore upper and lower case.** "Subway" and "subway" count as one.

## Adding cloud sync later

Sync goes behind the contract in `repository.ts`. IDs, timestamps and `deletedAt` exist so that changes can be merged between devices. Screens should need little change beyond a login and a sync status.

## Screens and updates

- **All data is loaded once** by `DataProvider` and kept current by live queries. Screens read it through hooks and do not wait.
- **Filters live in the address**, so Back works and Overview can link to a filtered History.
- **Screens are not loaded on demand.** An app update removes the old files, so a page that was already open could no longer load them.
- **Updates install in the background** and apply the next time the app is opened. The app never reloads by itself.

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
- Both storages pass the same tests, in `repository-contract.ts`.
- Screens are tested with the real services on top of the in-memory storage.

## Avoid

- Separate packages or a separate backend.
- Interfaces for things with only one version. Storage is the exception, because it is planned to change.
