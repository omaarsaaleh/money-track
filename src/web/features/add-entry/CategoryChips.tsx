import { useEffect, useRef } from 'react'
import type { EntryType } from '../../../core/domain/entry'
import { useCategories, useCategoryLookup } from '../../hooks'
import { Chip } from '../../ui'
import { toggleCategory, type UpdateForm } from './form'

type CategoryChipsProps = {
  type: EntryType
  selectedId: string
  /** Stays on offer after the user clears it. */
  initialId: string
  onToggle: UpdateForm
}

/**
 * One row that scrolls sideways, so the screen stays the same however many there are. Its right
 * edge fades out to show that there can be more.
 */
export function CategoryChips({ type, selectedId, initialId, onToggle }: CategoryChipsProps) {
  const selectedRef = useRef<HTMLButtonElement>(null)
  const visible = useCategories(type)
  const categoryFor = useCategoryLookup()
  // Offered even when hidden in settings, because the entry already uses it.
  const hidden = [initialId, selectedId].map(categoryFor).find((category) => category.hidden)
  const categories = hidden ? [hidden, ...visible] : visible

  // A category filled in from the merchant can be outside the visible part.
  useEffect(() => {
    selectedRef.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [selectedId])

  return (
    <div
      role="group"
      aria-label="Category"
      className="-mx-4 flex shrink-0 scroll-px-12 scrollbar-none gap-x-5 overflow-x-auto overscroll-x-contain pr-12 pl-4 mask-r-from-[calc(100%-3rem)]"
    >
      {categories.map(({ id, name, color }) => {
        const isSelected = id === selectedId
        return (
          <Chip
            key={id}
            ref={isSelected ? selectedRef : undefined}
            selected={isSelected}
            color={color}
            onClick={() => onToggle((form) => toggleCategory(form, id ?? ''))}
          >
            {name}
          </Chip>
        )
      })}
    </div>
  )
}
