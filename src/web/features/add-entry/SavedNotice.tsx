import { Button } from '../../ui'

export type Notice = { message: string; onUndo?: (() => void) | undefined }

/** Tells that an entry was saved, in the empty amount area so it never covers a control. */
export function SavedNotice({ notice }: { notice: Notice | undefined }) {
  return (
    <>
      {/* Always on the page, because screen readers only announce changes to a known region. */}
      <p
        role="status"
        aria-label="Last action"
        className={notice ? 'min-w-0 text-title wrap-break-word' : 'sr-only'}
      >
        {notice?.message}
      </p>
      {notice?.onUndo ? (
        <Button variant="ghost" className="shrink-0" onClick={notice.onUndo}>
          Undo
        </Button>
      ) : null}
    </>
  )
}
