/** The color of a category. Hidden from screen readers, so always show its name in text too. */
export function CategoryMark({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-3 shrink-0"
      style={{ backgroundColor: color }}
    />
  )
}
