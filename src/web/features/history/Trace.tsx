type TraceProps = {
  /** From 0 to 1. A flat line means nothing was spent. */
  height?: number
  color?: string | undefined
}

/** One piece of the line that runs down the list. Fills the height of its row, so pieces join. */
export function Trace({ height = 0, color }: TraceProps) {
  const top = (71 - height * 64).toFixed(1)

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 72 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-y-0 left-0 h-full w-18 fill-none stroke-ink stroke-[1.5]"
    >
      <path
        d={height > 0 ? `M71 0V26Q71 45 ${top} 50Q71 55 71 74V100` : 'M71 0V100'}
        style={{ fill: color }}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  )
}
