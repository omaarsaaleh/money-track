import { useState } from 'react'
import { COMMON_CURRENCIES, describeCurrency, useSettings, useSettingsActions } from '../../hooks'
import { Field, Select } from '../../ui'
import { OtherCurrencyForm } from './OtherCurrencyForm'
import { useSave } from './useSave'

const OTHER = 'other'

export function CurrencySetting() {
  const { mainCurrency, isCurrencyLocked } = useSettings()
  const { setMainCurrency } = useSettingsActions()
  const { save, error } = useSave()
  const [isOther, setIsOther] = useState(false)

  if (isCurrencyLocked) {
    return (
      <div>
        <p className="text-label font-medium">Main currency</p>
        <p className="mt-1">{describeCurrency(mainCurrency)}</p>
        <p className="mt-1 text-caption text-pretty text-muted">
          This cannot change once an entry has been added, even a deleted one.
        </p>
      </div>
    )
  }

  const choices = COMMON_CURRENCIES.includes(mainCurrency)
    ? COMMON_CURRENCIES
    : [mainCurrency, ...COMMON_CURRENCIES]

  return (
    <>
      <Field
        label="Main currency"
        hint="Totals are shown in this currency. It cannot change once you add an entry."
        error={error}
      >
        {(control) => (
          <Select
            {...control}
            value={isOther ? OTHER : mainCurrency}
            onChange={({ target: { value } }) => {
              setIsOther(value === OTHER)
              if (value !== OTHER) void save(() => setMainCurrency(value))
            }}
          >
            {choices.map((code) => (
              <option key={code} value={code}>
                {describeCurrency(code)}
              </option>
            ))}
            <option value={OTHER}>Another currency</option>
          </Select>
        )}
      </Field>
      {isOther ? <OtherCurrencyForm onSaved={() => setIsOther(false)} /> : null}
    </>
  )
}
