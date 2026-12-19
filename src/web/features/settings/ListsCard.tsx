import type { EntryType } from '../../../core/domain/entry'
import {
  formatEntryCount,
  useCategoryEntryCount,
  useCategoryList,
  useSettings,
  useSettingsActions,
} from '../../hooks'
import { Card } from '../../ui'
import { NamedItems, type Deletion } from './NamedItems'

export function ListsCard() {
  const { paymentMethods } = useSettings()
  const entryCountFor = useCategoryEntryCount()
  const actions = useSettingsActions()

  const deletion: Deletion = {
    onDelete: actions.deleteCategory,
    describe: (id) => {
      const count = entryCountFor(id)
      return count === 0
        ? 'No entries use it.'
        : `${formatEntryCount(count)} will become Uncategorized.`
    },
  }

  return (
    <Card title="Categories and payment methods">
      <ul>
        {(['spending', 'income'] as const).map((type) => (
          <li key={type}>
            <CategoryItems type={type} deletion={deletion} />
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

function CategoryItems({ type, deletion }: { type: EntryType; deletion: Deletion }) {
  const { addCategory, updateCategory } = useSettingsActions()
  return (
    <NamedItems
      title={type === 'spending' ? 'Spending categories' : 'Income categories'}
      kind={`${type} category`}
      items={useCategoryList(type)}
      onAdd={(name) => addCategory(type, name)}
      onEdit={updateCategory}
      deletion={deletion}
    />
  )
}
