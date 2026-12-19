import { useState } from 'react'
import { useToday } from '../../hooks'

type Selection = { monthsBack: number; chosenOn: string }

/** Kept outside the component, so the month is still selected after a visit to History. */
let lastSelection: Selection | undefined

/** 0 is the current month. A new day starts on the current month again. */
export function useSelectedMonth(): [number, (monthsBack: number) => void] {
  const today = useToday()
  const [selection, setSelection] = useState(lastSelection)

  function select(monthsBack: number) {
    lastSelection = { monthsBack, chosenOn: today }
    setSelection(lastSelection)
  }

  return [selection?.chosenOn === today ? selection.monthsBack : 0, select]
}
