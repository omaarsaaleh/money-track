/** Names that differ only in case or outer spaces are the same name. */
export function isSameName(a: string, b: string): boolean {
  return toNameKey(a) === toNameKey(b)
}

/** The form of a name used to compare it with others. */
export function toNameKey(name: string): string {
  return name.trim().toLowerCase()
}
