import { Component, type ReactNode } from 'react'
import { Button } from '../ui'

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  override state = { hasFailed: false }

  static getDerivedStateFromError() {
    return { hasFailed: true }
  }

  override render() {
    return this.state.hasFailed ? (
      <ErrorMessage title="Something went wrong">
        Entries you saved are not affected. Reload to continue.
      </ErrorMessage>
    ) : (
      this.props.children
    )
  }
}

export function StorageError() {
  return (
    <ErrorMessage title="Your entries could not be read">
      Nothing was changed. Reload to try again. If it keeps happening, do not delete the app or
      clear its data, because your entries may still be on this device.
    </ErrorMessage>
  )
}

function ErrorMessage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center">
      <h1 className="text-title font-semibold">{title}</h1>
      <p className="max-w-xs text-muted">{children}</p>
      <Button onClick={() => window.location.reload()}>Reload</Button>
    </main>
  )
}
