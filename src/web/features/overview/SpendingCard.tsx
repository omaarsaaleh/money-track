import { Card } from '../../ui'
import { CategoryList, type CategoryTotal } from './CategoryList'

type SpendingCardProps = {
  categories: CategoryTotal[]
  currency: string
  emptyText: string
  onOpen: (categoryId: string | null) => void
}

export function SpendingCard({ categories, currency, emptyText, onOpen }: SpendingCardProps) {
  return (
    <Card title="Spending by category">
      {categories.length === 0 ? (
        <p className="text-label text-muted">{emptyText}</p>
      ) : (
        <CategoryList categories={categories} currency={currency} onOpen={onOpen} />
      )}
    </Card>
  )
}
