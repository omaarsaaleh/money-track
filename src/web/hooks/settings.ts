import type { EntryType } from '../../core/domain/entry'
import type { PaymentMethod, Settings } from '../../core/domain/settings'
import type { SettingsService } from '../../core/services/settings'
import { useData } from './data'
import { useServices } from './services'

/** A category ready to show. `id` is null for "Uncategorized". */
export type CategoryView = { id: string | null; name: string; color: string; hidden: boolean }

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

export function useCategories(type: EntryType): CategoryView[] {
  return categoryViews(useData().settings, type).filter(({ hidden }) => !hidden)
}

export function useCategoryLookup(): (id?: string | null) => CategoryView {
  const { settings } = useData()
  const views = new Map(
    [...categoryViews(settings, 'spending'), ...categoryViews(settings, 'income')].map((view) => [
      view.id,
      view,
    ]),
  )
  return (id) => views.get(id ?? null) ?? UNCATEGORIZED
}

export function usePaymentMethods(): PaymentMethod[] {
  return useData().settings.paymentMethods.filter(({ hidden }) => !hidden)
}

export function usePaymentMethodLookup(): (id?: string | null) => string | undefined {
  const { paymentMethods } = useData().settings
  return (id) => paymentMethods.find((method) => method.id === id)?.name
}

/** Colors follow the position in settings, so hiding or filtering never repaints the rest. */
function categoryViews(settings: Settings, type: EntryType): CategoryView[] {
  return settings.categories
    .filter((category) => category.type === type)
    .map(({ id, name, hidden }, index) => ({
      id,
      name,
      hidden,
      color: index < CHART_COLORS ? `var(--chart-${index + 1})` : 'var(--chart-other)',
    }))
}
