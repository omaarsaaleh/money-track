// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addFakeDialogs } from '../../testing'
import { renderSettings, sampleEntry } from './render-with-data'

beforeEach(addFakeDialogs)
afterEach(cleanup)

const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const nameInput = () => screen.getByLabelText<HTMLInputElement>('Name')

it('goes back to Overview', async () => {
  await renderSettings()
  await userEvent.click(screen.getByRole('link', { name: 'Back to Overview' }))
  expect(screen.getByText('The overview')).toBeTruthy()
})

describe('main currency', () => {
  it('can be picked from the list', async () => {
    const storage = await renderSettings()
    await userEvent.selectOptions(screen.getByLabelText('Main currency'), 'USD')
    await waitFor(async () => expect((await storage.settings.get()).mainCurrency).toBe('USD'))
  })

  it('can be any other code, and keeps a wrong one to correct', async () => {
    const storage = await renderSettings()
    await userEvent.selectOptions(screen.getByLabelText('Main currency'), 'Another currency')
    const code = screen.getByLabelText<HTMLInputElement>('Currency code')

    await userEvent.type(code, 'qqq{Enter}')
    expect((await screen.findByRole('alert')).textContent).toContain('QQQ is not a known currency')
    expect(code.value).toBe('qqq')

    await userEvent.clear(code)
    await userEvent.type(code, 'jpy{Enter}')
    await waitFor(() => expect(screen.queryByLabelText('Currency code')).toBeNull())
    expect((await storage.settings.get()).mainCurrency).toBe('JPY')
    expect(screen.getByLabelText<HTMLSelectElement>('Main currency').value).toBe('JPY')
  })

  it('is plain text with a reason once there are entries', async () => {
    await renderSettings([sampleEntry()])
    expect(screen.queryByLabelText('Main currency')).toBeNull()
    expect(screen.getByText(/cannot change once an entry has been added/)).toBeTruthy()
  })
})

it('saves the day the month starts', async () => {
  const storage = await renderSettings()
  await userEvent.selectOptions(screen.getByLabelText('Month starts on'), '31')
  await waitFor(async () => expect((await storage.settings.get()).monthStartDay).toBe(31))
})

describe('categories', () => {
  it('adds one to the chosen type only', async () => {
    const storage = await renderSettings()
    await click(/^Income categories/)
    await click('Add income category')
    await userEvent.type(nameInput(), 'Bonus{Enter}')

    expect(await screen.findByRole('button', { name: 'Bonus' })).toBeTruthy()
    expect((await storage.settings.get()).categories.at(-1)).toMatchObject({
      name: 'Bonus',
      type: 'income',
    })
  })

  it('shows a taken name next to the field and keeps what was typed', async () => {
    await renderSettings()
    await click(/^Spending categories ?1, 1 hidden$/)
    await click('Add spending category')
    await userEvent.type(nameInput(), 'taxi{Enter}')

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Taxi already exists, but it is hidden',
    )
    expect(nameInput().value).toBe('taxi')
  })

  it('renames and hides in one save, and shows a hidden one again', async () => {
    const storage = await renderSettings()
    const food = async () =>
      (await storage.settings.get()).categories.find(({ id }) => id === 'food')

    await click(/^Spending categories/)
    await click('Food')
    await userEvent.clear(nameInput())
    await userEvent.type(nameInput(), 'Eating out')
    await userEvent.click(screen.getByRole('radio', { name: 'Hide' }))
    await click('Save')
    await waitFor(async () =>
      expect(await food()).toMatchObject({ name: 'Eating out', hidden: true }),
    )

    const row = await screen.findByRole('button', { name: /Eating out/ })
    expect(within(row).getByText('Hidden')).toBeTruthy()
    await userEvent.click(row)
    await userEvent.click(screen.getByRole('radio', { name: 'Show' }))
    await click('Save')
    await waitFor(async () => expect(await food()).toMatchObject({ hidden: false }))
  })
})

describe('deleting a category', () => {
  it('asks first, then leaves its entries uncategorized', async () => {
    const storage = await renderSettings([
      sampleEntry({ id: 'a', categoryId: 'food' }),
      sampleEntry({ id: 'b', categoryId: 'food' }),
    ])
    await click(/^Spending categories/)
    await click('Food')
    await click('Delete spending category')
    expect(screen.getByText(/2 entries will become Uncategorized/)).toBeTruthy()

    await click('Keep it')
    await click('Delete spending category')
    await click('Delete')

    await waitFor(async () =>
      expect((await storage.entries.list()).map(({ categoryId }) => categoryId)).toEqual([
        undefined,
        undefined,
      ]),
    )
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Food' })).toBeNull())
    expect(
      (await storage.settings.get()).categories.find(({ id }) => id === 'food')?.deletedAt,
    ).toBeTruthy()
  })

  it('is not offered for payment methods', async () => {
    await renderSettings()
    await click(/^Payment methods/)
    await click('Cash')
    expect(screen.queryByRole('button', { name: /Delete/ })).toBeNull()
  })
})

it('adds and hides payment methods', async () => {
  const storage = await renderSettings()
  await click(/^Payment methods/)
  await click('Add payment method')
  await userEvent.type(nameInput(), 'Wallet{Enter}')
  await userEvent.click(await screen.findByRole('button', { name: 'Wallet' }))
  await userEvent.click(await screen.findByRole('radio', { name: 'Hide' }))
  await click('Save')
  await waitFor(async () =>
    expect((await storage.settings.get()).paymentMethods).toMatchObject([
      { name: 'Cash', hidden: false },
      { name: 'Wallet', hidden: true },
    ]),
  )
})

it('says so when storage fails, and keeps what was typed', async () => {
  const storage = await renderSettings()
  storage.settings.update = () => Promise.reject(new Error('Disk full'))
  await click(/^Payment methods/)
  await click('Add payment method')
  await userEvent.type(nameInput(), 'Wallet{Enter}')
  expect((await screen.findByRole('alert')).textContent).toBe('This was not saved. Try again.')
  expect(nameInput().value).toBe('Wallet')
})

it('saves once when the form is sent twice', async () => {
  const storage = await renderSettings()
  const update = vi.spyOn(storage.settings, 'update')
  await click(/^Payment methods/)
  await click('Add payment method')
  await userEvent.type(nameInput(), 'Wallet')
  const form = nameInput().closest('form')!

  await act(async () => {
    fireEvent.submit(form)
    fireEvent.submit(form)
  })

  expect(update).toHaveBeenCalledOnce()
  expect(screen.queryByRole('alert')).toBeNull()
})
