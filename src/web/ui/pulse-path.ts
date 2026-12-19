type PulseOptions = {
  /** Where the line runs when nothing happens. */
  baseline: number
  /** How far a peak of 1 rises above it. */
  height: number
  left: number
  /** The distance from one day to the next. */
  step: number
}

/** An SVG line with one peak per day. Heights go from 0 to 1. */
export function pulsePath(heights: number[], options: PulseOptions): string {
  const { baseline, left, step } = options
  const end = left + (heights.length - 1) * step
  const peaks = heights.map((height, day) =>
    height > 0 ? peak(left + day * step, height, options) : '',
  )
  return `M${round(left)} ${baseline}${peaks.join('')}L${round(end)} ${baseline}`
}

function peak(x: number, size: number, { baseline, height, step }: PulseOptions): string {
  const top = round(baseline - size * height)
  const [foot, bend] = [step * 0.42, step * 0.12]
  return (
    `L${round(x - foot)} ${baseline}` +
    `Q${round(x - bend)} ${baseline} ${round(x)} ${top}` +
    `Q${round(x + bend)} ${baseline} ${round(x + foot)} ${baseline}`
  )
}

function round(value: number): number {
  return Math.round(value * 10) / 10
}
