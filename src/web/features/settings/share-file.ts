export type ShareResult = 'shared' | 'cancelled' | 'needs-new-tap' | 'failed'

export function canShareFile(file: File): boolean {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

export async function shareFile(file: File): Promise<ShareResult> {
  try {
    await navigator.share({ files: [file] })
    return 'shared'
  } catch (error) {
    const reason = error instanceof Error || error instanceof DOMException ? error.name : ''
    if (reason === 'AbortError') return 'cancelled'
    // Safari only allows sharing shortly after a tap.
    if (reason === 'NotAllowedError') return 'needs-new-tap'
    console.error(error)
    return 'failed'
  }
}

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  // The browser may still be reading the file right after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
