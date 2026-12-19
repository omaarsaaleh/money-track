import { countEntriesInCategory, isDeleted } from '../../core/domain/categories'
import type { EntryType } from '../../core/domain/entry'
import type { PaymentMethod, Settings } from '../../core/domain/settings'
import type { SettingsService } from '../../core/services/settings'
import { useData } from './data'
import { useServices } from './services'

/** A category ready to show. `id` is null for "Uncategorized". */
export type CategoryView = { id: string | null; name: string; color: string; hidden: boolean }

/** A category from settings, so it always has an ID. */
export type SavedCategoryView = CategoryView & { id: string }

const CHART_COLORS = 8
const UNCATEGORIZED: CategoryView = {
  id: null,
  name: 'Uncategorized',
  color: 'var(--chart-other)',
  hidden: false,
}

export function useSettings(): Settings & { isCurrencyLocked: boolean } {
  const { settings, entries } = useData()
  return { ...settings, isCurrencyLocked: entries.length > 0 }
}

export function useSettingsActions(): SettingsService {
  return useServices().settings
}

/** Categories to pick from. */
export function useCategories(type: EntryType): CategoryView[] {
  return useCategoryList(type).filter(({ hidden }) => !hidden)
}

/** Every category that is not deleted, hidden ones too. */
export function useCategoryList(type: EntryType): SavedCategoryView[] {
  return categoryViews(useData().settings, type)
}

export function useCategoryLookup(): (id?: string | null) => CategoryView {
  const { settings } = useData()
  const views = new Map(
    [...categoryViews(settings, 'spending'), ...categoryViews(settings, 'income')].map((view) => [
      view.id,
      view,
    ]),
  )
  return (id) => (id ? views.get(id) : undefined) ?? UNCATEGORIZED
}

/** How many visible entries use each category. */
export function useCategoryEntryCount(): (id: string) => number {
  const { entries } = useData()
  return (id) => countEntriesInCategory(entries, id)
}

export function usePaymentMethods(): PaymentMethod[] {
  return useData().settings.paymentMethods.filter(({ hidden }) => !hidden)
}

export function usePaymentMethodLookup(): (id?: string | null) => string | undefined {
  const { paymentMethods } = useData().settings
  return (id) => paymentMethods.find((method) => method.id === id)?.name
}

/**
 * Colors follow the position in settings, so hiding, deleting or filtering never repaints
 * the rest. Deleted categories are left out, so their entries show as "Uncategorized".
 */
function categoryViews(settings: Settings, type: EntryType): SavedCategoryView[] {
  return settings.categories
    .filter((category) => category.type === type)
    .map((category, index) => ({
      category,
      color: index < CHART_COLORS ? `var(--chart-${index + 1})` : 'var(--chart-other)',
    }))
    .filter(({ category }) => !isDeleted(category))
    .map(({ category: { id, name, hidden }, color }) => ({ id, name, hidden, color }))
}
