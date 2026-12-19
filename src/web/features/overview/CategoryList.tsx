import { ChevronRight } from 'lucide-react'
import { formatAmount, type CategoryView } from '../../hooks'
import { Amount, ListRow } from '../../ui'

export type CategoryTotal = { id: string | null; category: CategoryView; total: number }

type CategoryListProps = {
  /** Largest first. */
  categories: CategoryTotal[]
  currency: string
  onOpen: (categoryId: string | null) => void
}

/** Each bar is measured against the largest category. */
export function CategoryList({ categories, currency, onOpen }: CategoryListProps) {
  const largest = categories[0]?.total ?? 0

  return (
    <ul>
      {categories.map(({ id, category, total }) => (
        <li key={id}>
          <ListRow
            divided={false}
            leading={
              <span aria-hidden="true" className="flex w-20 justify-end">
                <span
                  className="h-3.5 min-w-0.5"
                  style={{
                    backgroundColor: category.color,
                    width: `${((total / largest) * 100).toFixed(1)}%`,
                  }}
                />
              </span>
            }
            title={category.name}
            trailing={
              <span className="flex items-center gap-1">
                <Amount text={formatAmount(total, currency)} />
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
              </span>
            }
            onClick={() => onOpen(id)}
          />
        </li>
      ))}
    </ul>
  )
}
