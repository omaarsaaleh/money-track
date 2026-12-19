/**
 * The time to store for an edit, always later than the `previous` one.
 * Otherwise, after the phone's clock moves back, an older backup would win over the edit.
 */
export function timeAfter(previous: string, now: Date): string {
  return new Date(Math.max(now.getTime(), Date.parse(previous) + 1)).toISOString()
}
