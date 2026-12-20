# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

An installable web app (PWA), opened from the phone's home screen.

- **App:** Vite, React, TypeScript, Tailwind
- **Data:** IndexedDB through Dexie, stored on the device
- **Offline and install:** `vite-plugin-pwa`
- **Hosting:** any static host. See ARCHITECTURE.md

## Users

One person: the owner. They log their own spending and income on their phone, often right after paying.

There are no other users, no accounts and no App Store release.

## Product Purpose

money-track records what the owner spends and earns, and shows where the money goes over time.

It succeeds if logging is quick enough to keep doing. The target is about 3 seconds for a basic entry.

## Positioning

Each entry can record both who was paid and what it was bought through. "Subway via Talabat" counts toward Subway and toward Talabat, so either total can be checked.

## Operating Context

- Used on a phone, one entry at a time, and must work offline.
- Purchases often go through another service, such as Talabat or the App Store.
- Some purchases are charged in a different currency.

## Capabilities and Constraints

### Entry fields

| Field | Required | Notes |
|---|---|---|
| Type | Yes | Spending or income. Defaults to spending |
| Amount | Yes | |
| Currency | Yes | Defaults to the main currency (EGP) |
| Date | Yes | Defaults to today |
| Category | No | Shown as "Uncategorized" when empty |
| Merchant | No | Who was paid. Labelled "From" for income |
| Via | No | The app or store used. Hidden for income |
| Payment method | No | For example cash, card or bank transfer |
| Note | No | |

Examples:

| Purchase | Merchant | Via |
|---|---|---|
| Sandwich | Subway | Talabat |
| Claude subscription | Claude | App Store |

### Version 1

**Add**
- The + in the middle of the tab bar opens Add, with the phone's number keyboard ready for the amount.
- Only the amount has to be typed. Category is one tap. Every other field is on the same screen, below it.
- Merchant and Via suggest names used before.
- Picking a known merchant can fill in its last category and Via. Both stay editable.
- Under the amount, the month's total spent. While an amount is typed, it shows the total before and after, such as "1,250 → 1,400".
- Saving goes back to Home and offers Undo. Closing keeps what was typed for next time.

**History**
- Entries are grouped by day, and each month starts with its name and total spent.
- Entries can be edited and deleted, and a delete can be undone.
- **Repeat:** log an old entry again with today's date.
- **Refund:** a refunded entry stays in history but stops counting as spending.
- **Search:** covers merchant, via and notes.
- **Filters:** category, date, merchant, via and payment method.

**Home**
- The app opens on Home, the month's overview.
- Total spent this month leads. Income and what's left are secondary.
- Comparison with the previous month. The current month is compared up to the same day.
- Charts for spending per day, income and spending per month, and totals by category. Charts follow the active filters.

**Settings**
- Main currency. Defaults to EGP, and is locked after the first entry.
- The day the month starts. Defaults to the 1st.
- Categories, separate for spending and income: add, rename, hide or delete. Deleting asks first, and its entries become "Uncategorized".
- Payment methods: edit the list.

**Backup**
- Export and import all data. An import merges: the newest version of each entry wins.
- A reminder when there has been no export for 30 days.

### Later

- Recurring entries, such as subscriptions and salary (first in line)
- Budgets, overall or per category
- Cloud sync

### Out of scope

- Bank connections
- Receipt scanning
- Splitting costs with other people
- Account balances and transfers

### Constraints

- **Data lives only on the device.** Deleting the app or losing the phone loses everything since the last export.
- **Cloud sync must be easy to add.** Every record has a unique ID, created and updated times, and a deleted marker instead of being erased. All data access goes through one layer.
- **English only.**

### Terms

- **Entry:** one spending or income record.
- **Merchant:** who was paid.
- **Via:** the app or store the purchase went through.
- **Left:** income minus spending for the month. It is not a bank balance.

### Decisions

- **Other currencies:** enter the original amount plus its cost in the main currency, so totals add up without exchange rates.
- **Main currency:** locked once any entry exists, even a deleted one.
- **Refunds:** full refunds only.
- **Deleting a category:** cannot be undone, and an older backup does not bring it back. Hiding is the way to keep it on old entries.
- **Appearance:** follows the phone's light or dark setting.

## Brand Commitments

- The name is money-track.
- It must not feel like a bank: not corporate, cold or formal.
- The look is Pulse: spending drawn as a line with peaks. See DESIGN.md.
- Revolut sets the quality bar. Match its polish, do not copy it.

## Evidence on Hand

No real entries exist yet. Label sample data as sample data.

## Product Principles

1. **Fast to log.** Nothing optional may slow down a basic entry.
2. **Optional means optional.** An entry with only an amount is complete, and the app never nags for more.
3. **Totals must be right.** Refunds, currencies and filters never produce a misleading number.
4. **The data belongs to the owner.** It can always be exported, and it stays on the device until sync is added on purpose.
5. **Simple first.** New features wait until real use shows they are needed.
