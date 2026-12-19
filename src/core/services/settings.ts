import { clearCategory, isDeleted } from '../domain/categories'
import type { EntryType } from '../domain/entry'
import { isKnownCurrency } from '../domain/money'
import { isValidStartDay } from '../domain/month'
import { isSameName } from '../domain/names'
import type { Category, PaymentMethod, Settings } from '../domain/settings'
import { timeAfter } from '../domain/timestamps'
import type { DataStorage, EntryRepository, SettingsRepository } from '../storage/repository'

export type SettingsServiceOptions = {
  entries: EntryRepository
  settings: SettingsRepository
  /** Changes entries and settings together. */
  update: DataStorage['update']
  newId: () => string
  now: () => Date
}

export class InvalidSettingError extends Error {
  override name = 'InvalidSettingError'
}

export type SettingsService = ReturnType<typeof createSettingsService>

export function createSettingsService(options: SettingsServiceOptions) {
  const { entries, settings, update, newId, now } = options

  /** Changes the stored settings in one step, so an overlapping change is never undone. */
  async function change(update: (stored: Settings) => Partial<Settings>): Promise<void> {
    await settings.update((stored) => ({
      ...stored,
      ...update(stored),
      updatedAt: timeAfter(stored.updatedAt, now()),
    }))
  }

  async function setMainCurrency(currency: string): Promise<void> {
    if (!isKnownCurrency(currency)) {
      throw new InvalidSettingError(`${currency || 'This'} is not a known currency`)
    }
    if (currency === (await settings.get()).mainCurrency) return
    // Deleted entries count too, because a delete can be undone.
    if ((await entries.list()).length > 0) {
      throw new InvalidSettingError('The main currency cannot change once you have entries')
    }
    await change(() => ({ mainCurrency: currency }))
  }

  async function setMonthStartDay(day: number): Promise<void> {
    if (!isValidStartDay(day)) {
      throw new InvalidSettingError('The month must start on a day from 1 to 31')
    }
    await change(() => ({ monthStartDay: day }))
  }

  async function addCategory(type: EntryType, name: string): Promise<void> {
    await change(({ categories }) => {
      const checked = checkName(name, ofType(categories, type))
      return { categories: [...categories, { id: newId(), type, name: checked, hidden: false }] }
    })
  }

  async function updateCategory(id: string, changes: ItemChanges): Promise<void> {
    await change(({ categories }) => {
      const { type } = findCategory(categories, id)
      return { categories: edit(categories, id, changes, ofType(categories, type)) }
    })
  }

  /**
   * Deletes the category and leaves the entries that used it uncategorized, in one step.
   * It stays in settings as deleted, so an older backup cannot bring it back.
   */
  async function deleteCategory(id: string): Promise<void> {
    await update((stored) => {
      const { categories, updatedAt } = stored.settings
      findCategory(categories, id)
      const time = now()
      const deletedAt = timeAfter(updatedAt, time)
      return {
        entries: clearCategory(stored.entries, id, time),
        settings: {
          ...stored.settings,
          categories: categories.map((category) =>
            category.id === id ? { ...category, deletedAt } : category,
          ),
          updatedAt: deletedAt,
        },
      }
    })
  }

  async function addPaymentMethod(name: string): Promise<void> {
    await change(({ paymentMethods }) => {
      const checked = checkName(name, paymentMethods)
      return { paymentMethods: [...paymentMethods, { id: newId(), name: checked, hidden: false }] }
    })
  }

  async function updatePaymentMethod(id: string, changes: ItemChanges): Promise<void> {
    await change(({ paymentMethods }) => ({
      paymentMethods: edit(paymentMethods, id, changes, paymentMethods),
    }))
  }

  /**
   * `exportedAt` is when the data was read, not when the file was shared. Entries added
   * in between are not in the file, so they still count as not backed up.
   *
   * Leaves `updatedAt` alone. Exporting changes no setting, so it must not make
   * this device's settings win over newer ones in an import.
   */
  async function markExported(exportedAt: string): Promise<void> {
    await settings.update((stored) => ({ ...stored, lastExportAt: exportedAt }))
  }

  return {
    setMainCurrency,
    setMonthStartDay,
    addCategory,
    updateCategory,
    deleteCategory,
    addPaymentMethod,
    updatePaymentMethod,
    markExported,
  }
}

type Item = Category | PaymentMethod
type ItemChanges = Partial<Pick<Item, 'name' | 'hidden'>>

/** Deleted ones are left out, so their names can be used again. */
function ofType(categories: Category[], type: EntryType): Category[] {
  return categories.filter((category) => category.type === type && !isDeleted(category))
}

/** Returns the trimmed name, or throws when it is blank or taken. */
function checkName(name: string, others: Item[]): string {
  const trimmed = name.trim()
  if (trimmed === '') throw new InvalidSettingError('Enter a name')
  const taken = others.find((item) => isSameName(item.name, trimmed))
  if (taken) {
    throw new InvalidSettingError(
      `${taken.name} already exists${taken.hidden ? ', but it is hidden' : ''}`,
    )
  }
  return trimmed
}

function findCategory(categories: Category[], id: string): Category {
  const category = find(categories, id)
  if (isDeleted(category)) throw new InvalidSettingError('This item no longer exists')
  return category
}

function find<T extends Item>(items: T[], id: string): T {
  const item = items.find((candidate) => candidate.id === id)
  if (!item) throw new InvalidSettingError('This item no longer exists')
  return item
}

/** `group` is where the name must be unique. An unchanged name is kept, even if it is taken. */
function edit<T extends Item>(items: T[], id: string, changes: ItemChanges, group: T[]): T[] {
  const item = find(items, id)
  const { name = item.name, hidden = item.hidden } = changes
  const others = group.filter((other) => other.id !== id)
  const changed = {
    ...item,
    name: name === item.name ? name : checkName(name, others),
    hidden,
  }
  return items.map((other) => (other.id === id ? changed : other))
}
