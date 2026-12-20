import type { Entry, EntryType } from '../../../core/domain/entry'
import type { EntryInput } from '../../../core/services/entries'
import { amountToInput, decimalsFor, InvalidEntryError, parseAmount } from '../../hooks'

/** What the user has entered so far. Empty text means "not filled in". */
export type EntryForm = {
  type: EntryType
  /** Typed text in `currency`. */
  amount: string
  /** Typed text in the main currency. Only used when `currency` is another one. */
  cost: string
  /** Left out for the main currency. May be half typed. */
  currency?: string | undefined
  /** Left out until the user picks one, so it stays today even after midnight. */
  date?: string | undefined
  /** One per type, so a category never carries over from spending to income. */
  categories: Record<EntryType, CategoryChoice>
  merchant: string
  via: string
  isViaChosen: boolean
  paymentMethodId: string
  note: string
}

/** `isChosen` is false while the category may still be filled in from the merchant. */
type CategoryChoice = { id: string; isChosen: boolean }

export type UpdateForm = (change: (form: EntryForm) => EntryForm) => void

const NO_CATEGORY: CategoryChoice = { id: '', isChosen: false }

export const EMPTY_FORM: EntryForm = {
  type: 'spending',
  amount: '',
  cost: '',
  categories: { spending: NO_CATEGORY, income: NO_CATEGORY },
  merchant: '',
  via: '',
  isViaChosen: false,
  paymentMethodId: '',
  note: '',
}

/** Every field of a saved entry counts as chosen, also the empty ones. */
export function formFrom(entry: Entry, mainCurrency: string): EntryForm {
  const { type, amount, currency, amountInMain, date } = entry
  const isForeign = currency !== mainCurrency
  return {
    ...EMPTY_FORM,
    type,
    amount: amountToInput(amount, currency),
    cost: isForeign ? amountToInput(amountInMain, mainCurrency) : '',
    currency: isForeign ? currency : undefined,
    date,
    categories: {
      spending: { id: '', isChosen: true },
      income: { id: '', isChosen: true },
      [type]: { id: entry.categoryId ?? '', isChosen: true },
    },
    merchant: entry.merchant ?? '',
    via: entry.via ?? '',
    isViaChosen: true,
    paymentMethodId: entry.paymentMethodId ?? '',
    note: entry.note ?? '',
  }
}

/** Picks a category, or clears it when it was already picked. Both count as a choice. */
export function toggleCategory(form: EntryForm, id: string): EntryForm {
  const isPicked = form.categories[form.type].id === id
  return withCategory(form, { id: isPicked ? '' : id, isChosen: true })
}

/** The cost belonged to the old currency, so it has to be entered again. */
export function withCurrency(form: EntryForm, currency: string | undefined): EntryForm {
  return currency === form.currency ? form : { ...form, currency, cost: '' }
}

/** True when a saved amount in another currency was changed, but not yet its cost. */
export function isCostOutdated(form: EntryForm, initial: EntryForm): boolean {
  return (
    form.currency !== undefined &&
    form.currency === initial.currency &&
    form.cost === initial.cost &&
    form.amount !== initial.amount
  )
}

/** Every change keeps the order of the fields, so equal text means equal forms. */
export function isChanged(form: EntryForm, initial: EntryForm): boolean {
  return JSON.stringify(form) !== JSON.stringify(initial)
}

/** Changes the merchant, and fills in what the user has not chosen from its last entry. */
export function withMerchant(
  form: EntryForm,
  merchant: string,
  last: { categoryId?: string | undefined; via?: string | undefined },
): EntryForm {
  const next = { ...form, merchant, via: form.isViaChosen ? form.via : (last.via ?? '') }
  return form.categories[form.type].isChosen
    ? next
    : withCategory(next, { id: last.categoryId ?? '', isChosen: false })
}

function withCategory(form: EntryForm, choice: CategoryChoice): EntryForm {
  return { ...form, categories: { ...form.categories, [form.type]: choice } }
}

/** Half-typed codes count as 2 decimals until they are complete. */
export function decimalsOf(currency: string): number {
  return isCurrencyCode(currency) ? decimalsFor(currency) : 2
}

function isCurrencyCode(text: string): boolean {
  return /^[A-Z]{3}$/.test(text)
}

/** Turns the form into what the entry service expects. The service checks the rest. */
export function toInput(form: EntryForm, mainCurrency: string): EntryInput {
  const currency = form.currency ?? mainCurrency
  if (!isCurrencyCode(currency)) {
    throw new InvalidEntryError('currency', 'Enter a three-letter currency code')
  }
  const cost = form.currency === undefined ? null : parseAmount(form.cost, mainCurrency)
  return {
    type: form.type,
    amount: readAmount(form.amount, currency),
    currency,
    ...(cost === null ? {} : { amountInMain: cost }),
    ...(form.date === undefined ? {} : { date: form.date }),
    categoryId: form.categories[form.type].id,
    merchant: form.merchant,
    via: form.via,
    paymentMethodId: form.paymentMethodId,
    note: form.note,
  }
}

function readAmount(text: string, currency: string): number {
  const decimals = decimalsFor(currency)
  // Happens when the currency is changed after typing, for example 12.50 USD to JPY.
  if ((text.split('.')[1] ?? '').length > decimals) {
    throw new InvalidEntryError(
      'amount',
      decimals === 0
        ? `${currency} amounts have no decimals`
        : `${currency} amounts have up to ${decimals} decimals`,
    )
  }
  return parseAmount(text, currency) ?? 0
}

const MAX_WHOLE_DIGITS = 12

/**
 * Keeps typed text a valid amount: digits and one decimal point, with no more decimals than
 * the currency has. A comma counts as the decimal point, as some keyboards type one.
 */
export function cleanAmount(text: string, decimals: number): string {
  const [whole = '', ...rest] = text
    .replace(/,/g, '.')
    .replace(/[^\d.]/g, '')
    .split('.')
  const digits = whole.replace(/^0+(?=\d)/, '').slice(0, MAX_WHOLE_DIGITS)
  if (rest.length === 0 || decimals === 0) return digits
  return `${digits || '0'}.${rest.join('').slice(0, decimals)}`
}
