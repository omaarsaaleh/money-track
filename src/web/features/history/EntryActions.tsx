import { useState } from 'react'
import { flushSync } from 'react-dom'
import type { Entry } from '../../../core/domain/entry'
import { InvalidEntryError, useEntryActions } from '../../hooks'
import { Button, ErrorText, useToast } from '../../ui'
import { rememberNeighbor } from './list-focus'

type EntryActionsProps = {
  entry: Entry
  name: string
  onClose: () => void
  onEdit: () => void
}

/** There is no "are you sure", because every action here can be undone. */
export function EntryActions({ entry, name, onClose, onEdit }: EntryActionsProps) {
  const actions = useEntryActions()
  const showToast = useToast()
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string>()

  /**
   * `action` saves the change and returns how to undo it.
   * `moveFocus` is for an action that removes the row the focus would return to.
   */
  async function run(
    message: string,
    action: () => Promise<() => Promise<unknown>>,
    moveFocus?: () => void,
  ) {
    setIsBusy(true)
    setError(undefined)
    try {
      const undo = await action()
      // The sheet closes right away, because the toast and the list are out of reach behind it.
      flushSync(onClose)
      moveFocus?.()
      showToast({
        message,
        action: { label: 'Undo', onClick: () => void tryUndo(undo, moveFocus) },
      })
    } catch (problem) {
      console.error(problem)
      setError(
        problem instanceof InvalidEntryError
          ? problem.message
          : 'That was not saved. Nothing has changed.',
      )
      setIsBusy(false)
    }
  }

  async function tryUndo(undo: () => Promise<unknown>, moveFocus?: () => void) {
    try {
      await undo()
      // The focus was on the Undo button, which is gone now.
      if (document.activeElement === document.body) moveFocus?.()
    } catch (problem) {
      console.error(problem)
      showToast({
        message: 'That was not undone',
        action: { label: 'Try again', onClick: () => void tryUndo(undo, moveFocus) },
      })
    }
  }

  const { id } = entry
  const repeat = () =>
    run(`${name} added again for today`, async () => {
      const copy = await actions.repeatEntry(id)
      return () => actions.deleteEntry(copy.id)
    })
  const refund = () =>
    run(`${name} marked as refunded`, async () => {
      await actions.refundEntry(id)
      return () => actions.undoRefund(id)
    })
  const undoRefund = () =>
    run(`${name} counts as spending again`, async () => {
      await actions.undoRefund(id)
      return () => actions.refundEntry(id)
    })
  const remove = () =>
    run(
      `${name} deleted`,
      async () => {
        await actions.deleteEntry(id)
        return () => actions.restoreEntry(id)
      },
      rememberNeighbor(id),
    )

  return (
    <>
      {error ? (
        <div className="mb-3">
          <ErrorText>{error}</ErrorText>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <Button disabled={isBusy} onClick={onEdit}>
          Edit
        </Button>
        <Button variant="secondary" disabled={isBusy} onClick={repeat}>
          Repeat
        </Button>
        {entry.type === 'spending' ? (
          <Button
            variant="secondary"
            disabled={isBusy}
            onClick={entry.refundedAt === undefined ? refund : undoRefund}
          >
            {entry.refundedAt === undefined ? 'Refund' : 'Undo refund'}
          </Button>
        ) : null}
        <Button
          variant="danger"
          disabled={isBusy}
          onClick={remove}
          className={entry.type === 'income' ? 'col-span-2' : undefined}
        >
          Delete
        </Button>
      </div>
    </>
  )
}
