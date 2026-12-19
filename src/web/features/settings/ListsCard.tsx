import type { EntryType } from '../../../core/domain/entry'
import {
  formatEntryCount,
  useCategoryEntryCount,
  useCategoryLookup,
  useSettings,
  useSettingsActions,
} from '../../hooks'
import { Card } from '../../ui'
import { NamedItems } from './NamedItems'

export function ListsCard() {
  const { categories, paymentMethods } = useSettings()
  const categoryFor = useCategoryLookup()
  const entryCountFor = useCategoryEntryCount()
  const actions = useSettingsActions()

  const categoriesOf = (type: EntryType) =>
    categories
      .filter((category) => category.type === type && !category.deletedAt)
      .map(({ id, name, hidden }) => ({ id, name, hidden, color: categoryFor(id).color }))

  return (
    <Card title="Categories and payment methods">
      <ul>
        {(['spending', 'income'] as const).map((type) => (
          <li key={type}>
            <NamedItems
              title={type === 'spending' ? 'Spending categories' : 'Income categories'}
              kind={`${type} category`}
              items={categoriesOf(type)}
              onAdd={(name) => actions.addCategory(type, name)}
              onEdit={actions.updateCategory}
              onDelete={actions.deleteCategory}
              describeDelete={(id) => {
                const count = entryCountFor(id)
                return count === 0
                  ? 'No entries use it.'
                  : `${formatEntryCount(count)} will become Uncategorized.`
              }}
            />
          </li>
        ))}
        <li>
          <NamedItems
            title="Payment methods"
            kind="payment method"
            items={paymentMethods}
            onAdd={actions.addPaymentMethod}
            onEdit={actions.updatePaymentMethod}
          />
        </li>
      </ul>
    </Card>
  )
}
