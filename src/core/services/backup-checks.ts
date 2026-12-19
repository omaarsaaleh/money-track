import type { Entry } from '../domain/entry'
import { isKnownCurrency, isValidAmount } from '../domain/money'
import { isValidDate, isValidStartDay } from '../domain/month'
import type { Settings } from '../domain/settings'

const OPTIONAL_TEXT = ['categoryId', 'merchant', 'via', 'paymentMethodId', 'note']
const OPTIONAL_TIMES = ['refundedAt', 'deletedAt']

export function areEntries(value: unknown, mainCurrency: string): value is Entry[] {
  return isListOf(value, (item) => isEntry(item, mainCurrency))
}

export function isSettings(value: unknown): value is Settings {
  return (
    isRecord(value) &&
    isCurrency(value.mainCurrency) &&
    typeof value.monthStartDay === 'number' &&
    isValidStartDay(value.monthStartDay) &&
    isListOf(
      value.categories,
      (item) =>
        isNamedItem(item) &&
        isEntryType(item.type) &&
        (item.deletedAt === undefined || isTimestamp(item.deletedAt)),
    ) &&
    isListOf(value.paymentMethods, isNamedItem) &&
    (value.lastExportAt === undefined || isTimestamp(value.lastExportAt)) &&
    isTimestamp(value.updatedAt)
  )
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isEntry(value: Record<string, unknown>, mainCurrency: string): boolean {
  return (
    isEntryType(value.type) &&
    isValidAmount(value.amount) &&
    isCurrency(value.currency) &&
    isValidAmount(value.amountInMain) &&
    // Otherwise the entry would show one amount and add another to the totals.
    (value.currency !== mainCurrency || value.amount === value.amountInMain) &&
    isText(value.date) &&
    isValidDate(value.date) &&
    isTimestamp(value.createdAt) &&
    isTimestamp(value.updatedAt) &&
    OPTIONAL_TEXT.every((key) => value[key] === undefined || isText(value[key])) &&
    OPTIONAL_TIMES.every((key) => value[key] === undefined || isTimestamp(value[key]))
  )
}

/** Names may repeat, because an import keeps the items of both devices. */
function isNamedItem(value: Record<string, unknown>): boolean {
  return isText(value.name) && typeof value.hidden === 'boolean'
}

/** A list of valid records, each with its own ID. */
function isListOf(
  value: unknown,
  isValid: (item: Record<string, unknown>) => boolean,
): value is unknown[] {
  if (!Array.isArray(value)) return false
  const items: unknown[] = value
  const ids = new Set<string>()
  for (const item of items) {
    if (!isRecord(item) || !isText(item.id) || ids.has(item.id) || !isValid(item)) return false
    ids.add(item.id)
  }
  return true
}

function isEntryType(value: unknown): boolean {
  return value === 'spending' || value === 'income'
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function isCurrency(value: unknown): boolean {
  return isText(value) && isKnownCurrency(value)
}

/** Accepts only the format the app writes, because timestamps are compared as text. */
function isTimestamp(value: unknown): boolean {
  if (!isText(value)) return false
  const time = Date.parse(value)
  return !Number.isNaN(time) && new Date(time).toISOString() === value
}
