import type { Entry } from '../../../core/domain/entry'
import { peakHeight, type CategoryView } from '../../hooks'
import { Amount, ListRow } from '../../ui'
import { costText, entryName, originalText } from './entry-text'
import { Trace } from './Trace'

type EntryRowProps = {
  entry: Entry
  category: CategoryView
  mainCurrency: string
  /** The highest spending in the list. */
  highest: number
  onSelect: (entry: Entry) => void
}

export function EntryRow({ entry, category, mainCurrency, highest, onSelect }: EntryRowProps) {
  const isRefunded = entry.refundedAt !== undefined
  const countsAsSpending = entry.type === 'spending' && !isRefunded
  // The category is already the title when there is no merchant.
  const subtitle = [entry.merchant && category.name, entry.note].filter(Boolean).join(' · ')
  const underAmount = [isRefunded && 'Refunded', originalText(entry, mainCurrency)]
    .filter(Boolean)
    .join(' · ')

  return (
    <ListRow
      divided={false}
      leading={
        // Keeps the space. The line itself covers the full height of the row.
        <span className="w-15">
          <span className="absolute inset-y-0 -left-2">
            <Trace
              height={countsAsSpending ? peakHeight(entry.amountInMain, highest) : 0}
              color={category.color}
            />
          </span>
        </span>
      }
      title={
        <>
          {entryName(entry, category)}
          {entry.via ? <span className="font-normal text-muted"> via {entry.via}</span> : null}
        </>
      }
      subtitle={subtitle}
      trailing={
        <span className="flex flex-col items-end">
          <Amount
            text={costText(entry, mainCurrency)}
            tone={entry.type === 'income' ? 'income' : 'neutral'}
            struck={isRefunded}
          />
          {underAmount ? <span className="text-caption text-muted">{underAmount}</span> : null}
        </span>
      }
      onClick={() => onSelect(entry)}
    />
  )
}
