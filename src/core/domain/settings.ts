import type { EntryType } from './entry'

/**
 * Hidden items stay in settings, because old entries may still use them.
 * A deleted category is kept with `deletedAt`, so a backup cannot bring it back.
 */
export type Category = {
  id: string
  type: EntryType
  name: string
  hidden: boolean
  deletedAt?: string
}

export type PaymentMethod = { id: string; name: string; hidden: boolean }

export type Settings = {
  /** Locked once any entry exists, because saved totals use it. */
  mainCurrency: string
  /** Day the month starts, 1 to 31. */
  monthStartDay: number
  categories: Category[]
  paymentMethods: PaymentMethod[]
  lastExportAt?: string
  updatedAt: string
}

const category = (type: EntryType, id: string, name: string): Category => ({
  id,
  type,
  name,
  hidden: false,
})

/** Fixed IDs, so a backup from another device refers to the same items. */
export const DEFAULT_SETTINGS: Settings = {
  mainCurrency: 'EGP',
  monthStartDay: 1,
  categories: [
    category('spending', 'groceries', 'Groceries'),
    category('spending', 'food', 'Food'),
    category('spending', 'transport', 'Transport'),
    category('spending', 'bills', 'Bills'),
    category('spending', 'shopping', 'Shopping'),
    category('spending', 'subscriptions', 'Subscriptions'),
    category('spending', 'health', 'Health'),
    category('spending', 'fun', 'Fun'),
    category('income', 'salary', 'Salary'),
    category('income', 'freelance', 'Freelance'),
    category('income', 'gifts', 'Gifts'),
  ],
  paymentMethods: [
    { id: 'cash', name: 'Cash', hidden: false },
    { id: 'card', name: 'Card', hidden: false },
    { id: 'bank-transfer', name: 'Bank transfer', hidden: false },
  ],
  updatedAt: '1970-01-01T00:00:00.000Z',
}
