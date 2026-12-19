import type { Entry } from '../domain/entry'
import { isValidDate } from '../domain/month'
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
  mainCurrency: string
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
  const { repository, mainCurrency, newId, now, today } = options

  async function find(id: string): Promise<Entry> {
    const entry = await repository.get(id)
    if (!entry) throw new Error(`Entry ${id} was not found`)
    return entry
  }

  async function store(entry: Entry): Promise<Entry> {
    await repository.save([entry])
    return entry
  }

  /** Checks the input and fills in the defaults. */
  function toFields(input: EntryInput) {
    const currency = input.currency ?? mainCurrency
    const amountInMain = currency === mainCurrency ? input.amount : input.amountInMain
    const date = input.date ?? today()

    if (!isPositiveWhole(input.amount)) {
      throw new InvalidEntryError('amount', 'Amount must be more than zero')
    }
    if (amountInMain === undefined || !isPositiveWhole(amountInMain)) {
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
        categoryId: input.categoryId,
        merchant: input.merchant,
        via: input.type === 'spending' ? input.via : undefined,
        paymentMethodId: input.paymentMethodId,
        note: input.note,
      }),
    }
  }

  async function addEntry(input: EntryInput): Promise<Entry> {
    const timestamp = now().toISOString()
    return store({ ...toFields(input), id: newId(), createdAt: timestamp, updatedAt: timestamp })
  }

  /** Replaces what the user can edit. Optional fields left out are cleared. */
  async function updateEntry(id: string, input: EntryInput): Promise<Entry> {
    const { createdAt, refundedAt, deletedAt } = await find(id)
    return store({
      ...toFields(input),
      ...withoutBlanks({ refundedAt: input.type === 'spending' ? refundedAt : undefined }),
      ...withoutBlanks({ deletedAt }),
      id,
      createdAt,
      updatedAt: now().toISOString(),
    })
  }

  async function deleteEntry(id: string): Promise<Entry> {
    const timestamp = now().toISOString()
    return store({ ...(await find(id)), deletedAt: timestamp, updatedAt: timestamp })
  }

  async function restoreEntry(id: string): Promise<Entry> {
    const entry: Entry = { ...(await find(id)), updatedAt: now().toISOString() }
    delete entry.deletedAt
    return store(entry)
  }

  async function refundEntry(id: string): Promise<Entry> {
    const entry = await find(id)
    if (entry.type !== 'spending')
      throw new InvalidEntryError('type', 'Only spending is refundable')
    const timestamp = now().toISOString()
    return store({ ...entry, refundedAt: timestamp, updatedAt: timestamp })
  }

  async function undoRefund(id: string): Promise<Entry> {
    const entry: Entry = { ...(await find(id)), updatedAt: now().toISOString() }
    delete entry.refundedAt
    return store(entry)
  }

  /** Logs the same entry again with today's date. */
  async function repeatEntry(id: string): Promise<Entry> {
    return addEntry({ ...(await find(id)), date: today() })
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

function isPositiveWhole(amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0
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
