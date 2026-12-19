import { isActiveCategory } from '../domain/categories'
import type { Entry } from '../domain/entry'
import { isValidDate } from '../domain/month'
import { isKnownCurrency, isValidAmount } from '../domain/money'
import type { Settings } from '../domain/settings'
import { timeAfter } from '../domain/timestamps'
import type { EntryRepository } from '../storage/repository'

export type EntryInput = Pick<Entry, 'type' | 'amount'> &
  Partial<
    Pick<
      Entry,
      | 'currency'
      | 'amountInMain'
      | 'date'
      | 'categoryId'
      | 'merchant'
      | 'via'
      | 'paymentMethodId'
      | 'note'
    >
  >

export type EntryServiceOptions = {
  repository: EntryRepository
  getSettings: () => Promise<Pick<Settings, 'mainCurrency' | 'categories'>>
  newId: () => string
  now: () => Date
  /** Today's local date, YYYY-MM-DD. */
  today: () => string
}

export class InvalidEntryError extends Error {
  readonly field: keyof EntryInput

  constructor(field: keyof EntryInput, message: string) {
    super(message)
    this.name = 'InvalidEntryError'
    this.field = field
  }
}

export type EntryService = ReturnType<typeof createEntryService>

export function createEntryService(options: EntryServiceOptions) {
  const { repository, getSettings, newId, now, today } = options

  /** Changes the stored entry in one step, so an overlapping action is never undone. */
  async function change(id: string, edit: (entry: Entry, time: string) => Entry): Promise<Entry> {
    return repository.update(id, (stored) => {
      const entry = assertFound(id, stored)
      const updatedAt = timeAfter(entry.updatedAt, now())
      return { ...edit(entry, updatedAt), updatedAt }
    })
  }

  /** Checks the input and fills in the defaults. */
  async function toFields(input: EntryInput) {
    const { mainCurrency, categories } = await getSettings()
    const currency = input.currency ?? mainCurrency
    const amountInMain = currency === mainCurrency ? input.amount : input.amountInMain
    const date = input.date ?? today()

    if (!isValidAmount(input.amount)) {
      throw new InvalidEntryError('amount', 'Amount must be more than zero')
    }
    // An unknown code has no reliable number of decimals, and a backup with it is rejected.
    if (!isKnownCurrency(currency)) {
      throw new InvalidEntryError('currency', 'Currency is not valid')
    }
    if (amountInMain === undefined || !isValidAmount(amountInMain)) {
      throw new InvalidEntryError('amountInMain', `Enter the cost in ${mainCurrency}`)
    }
    if (!isValidDate(date)) throw new InvalidEntryError('date', 'Date is not valid')

    return {
      type: input.type,
      amount: input.amount,
      currency,
      amountInMain,
      date,
      ...withoutBlanks({
        // A category deleted while the entry was being filled in is left out.
        categoryId:
          input.categoryId && isActiveCategory(categories, input.categoryId)
            ? input.categoryId
            : undefined,
        merchant: input.merchant,
        via: input.type === 'spending' ? input.via : undefined,
        paymentMethodId: input.paymentMethodId,
        note: input.note,
      }),
    }
  }

  async function addEntry(input: EntryInput): Promise<Entry> {
    const timestamp = now().toISOString()
    const fields = await toFields(input)
    const entry = { ...fields, id: newId(), createdAt: timestamp, updatedAt: timestamp }
    await repository.save([entry])
    return entry
  }

  /** Replaces what the user can edit. Optional fields left out are cleared. */
  async function updateEntry(id: string, input: EntryInput): Promise<Entry> {
    const fields = await toFields(input)
    return change(id, ({ createdAt, updatedAt, refundedAt, deletedAt }) => ({
      ...fields,
      ...withoutBlanks({
        refundedAt: input.type === 'spending' ? refundedAt : undefined,
        deletedAt,
      }),
      id,
      createdAt,
      updatedAt,
    }))
  }

  async function deleteEntry(id: string): Promise<Entry> {
    return change(id, (entry, time) => ({ ...entry, deletedAt: time }))
  }

  async function restoreEntry(id: string): Promise<Entry> {
    return change(id, (entry) => without(entry, 'deletedAt'))
  }

  async function refundEntry(id: string): Promise<Entry> {
    return change(id, (entry, time) => {
      if (entry.type !== 'spending') {
        throw new InvalidEntryError('type', 'Only spending is refundable')
      }
      return { ...entry, refundedAt: time }
    })
  }

  async function undoRefund(id: string): Promise<Entry> {
    return change(id, (entry) => without(entry, 'refundedAt'))
  }

  /** Logs the same entry again with today's date. */
  async function repeatEntry(id: string): Promise<Entry> {
    return addEntry({ ...assertFound(id, await repository.get(id)), date: today() })
  }

  return {
    addEntry,
    updateEntry,
    deleteEntry,
    restoreEntry,
    refundEntry,
    undoRefund,
    repeatEntry,
  }
}

function assertFound(id: string, entry: Entry | undefined): Entry {
  if (!entry) throw new Error(`Entry ${id} was not found`)
  return entry
}

function without(entry: Entry, field: 'deletedAt' | 'refundedAt'): Entry {
  const copy = { ...entry }
  delete copy[field]
  return copy
}

/** Trims text and drops fields that are empty. */
function withoutBlanks<Key extends string>(
  fields: Record<Key, string | undefined>,
): Partial<Record<Key, string>> {
  const result: Partial<Record<Key, string>> = {}
  for (const key in fields) {
    const text = fields[key]?.trim()
    if (text) result[key] = text
  }
  return result
}
