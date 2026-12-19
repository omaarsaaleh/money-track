import { useState } from 'react'
import { useSettingsActions } from '../../hooks'
import { Button, CurrencyCodeField } from '../../ui'
import { useSave } from './useSave'

export function OtherCurrencyForm({ onSaved }: { onSaved: () => void }) {
  const { setMainCurrency } = useSettingsActions()
  const { save, error } = useSave()
  const [code, setCode] = useState('')

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (event) => {
        event.preventDefault()
        if (await save(() => setMainCurrency(code.trim().toUpperCase()))) onSaved()
      }}
    >
      <CurrencyCodeField value={code} onChange={setCode} error={error} />
      <Button type="submit" full>
        Use this currency
      </Button>
    </form>
  )
}
