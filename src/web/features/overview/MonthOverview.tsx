import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import type { EntryType } from '../../../core/domain/entry'
import type { EntryFilters } from '../../../core/domain/filters'
import type { GroupTotal } from '../../../core/domain/totals'
import {
  formatMonth,
  useCategoryLookup,
  useMonthSeries,
  useOverview,
  useSettings,
  useToday,
} from '../../hooks'
import { Card } from '../../ui'
import { CategoryList, type CategoryTotal } from './CategoryList'
import { describeComparison, describeLater } from './comparison'
import { historyLink } from './historyLink'
import { MonthNav } from './MonthNav'
import { MonthsCard } from './MonthsCard'
import { PulseCard } from './PulseCard'
import { SpendingCard } from './SpendingCard'
import { TotalCard } from './TotalCard'
import { useSelectedMonth } from './useSelectedMonth'

type MonthOverviewProps = {
  filters: EntryFilters
  /** Date of the oldest entry. There is nothing to see before its month. */
  firstDate: string
  isFiltered: boolean
  /** Shown under the total. */
  notice: ReactNode
}

export function MonthOverview({ filters, firstDate, isFiltered, notice }: MonthOverviewProps) {
  const navigate = useNavigate()
  const today = useToday()
  const { mainCurrency: currency } = useSettings()
  const categoryFor = useCategoryLookup()
  const [monthsBack, selectMonth] = useSelectedMonth()
  const overview = useOverview(monthsBack, filters)
  const { period, summary } = overview
  const months = useMonthSeries(monthsBack, filters)

  const isCurrentMonth = monthsBack === 0
  const later = describeLater(summary.spent, overview.spentToCompare, currency)
  const hasOlder = firstDate < period.start

  const withCategory = ({ key, total }: GroupTotal): CategoryTotal => ({
    id: key,
    category: categoryFor(key),
    total,
  })
  const openHistory = (type: EntryType) => (categoryId: string | null) =>
    navigate(historyLink(filters, type, categoryId, period))

  return (
    <>
      <MonthNav
        month={formatMonth(period, today)}
        onOlder={hasOlder ? () => selectMonth(monthsBack + 1) : undefined}
        onNewer={isCurrentMonth ? undefined : () => selectMonth(monthsBack - 1)}
      />
      <TotalCard
        label={later ? 'Spent this month' : isCurrentMonth ? 'Spent so far' : 'Spent'}
        spent={summary.spent}
        income={summary.income}
        left={isFiltered ? undefined : summary.left}
        later={later}
        comparison={
          hasOlder
            ? describeComparison({
                spent: overview.spentToCompare,
                previousSpent: overview.previousSpent,
                comparedWith: overview.comparedWith,
                isCurrentMonth,
                isFiltered,
                currency,
                today,
              })
            : undefined
        }
        currency={currency}
      />
      {notice}
      <PulseCard months={months} selected={monthsBack} currency={currency} />
      <SpendingCard
        categories={overview.spendingByCategory.map(withCategory)}
        currency={currency}
        emptyText={isFiltered ? 'No spending matches your filters.' : 'No spending recorded.'}
        onOpen={openHistory('spending')}
      />
      {overview.incomeByCategory.length > 0 ? (
        <Card title="Income by category">
          <CategoryList
            categories={overview.incomeByCategory.map(withCategory)}
            currency={currency}
            onOpen={openHistory('income')}
          />
        </Card>
      ) : null}
      <MonthsCard
        months={months}
        selected={monthsBack}
        onSelect={selectMonth}
        currency={currency}
      />
    </>
  )
}
