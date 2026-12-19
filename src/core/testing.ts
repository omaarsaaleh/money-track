import type { Entry } from './domain/entry'

/** A valid entry for tests. Pass only the fields the test is about. */
export function anEntry(fields: Partial<Entry> = {}): Entry {
  return {
    id: 'entry-1',
    type: 'spending',
    amount: 10000,
    currency: 'EGP',
    amountInMain: fields.amount ?? 10000,
    date: '2026-12-19',
    createdAt: '2026-12-19T10:00:00.000Z',
    updatedAt: '2026-12-19T10:00:00.000Z',
    ...fields,
  }
}
