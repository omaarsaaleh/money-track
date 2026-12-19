import { useState } from 'react'
import { COMMON_CURRENCIES, describeCurrency, useSettings } from '../../hooks'
import { CurrencyCodeField, Field, Select } from '../../ui'

const OTHER = 'other'

type CurrencyFieldProps = {
  /** Left out for the main currency. */
  value: string | undefined
  error: string | undefined
  onChange: (currency: string | undefined) => void
}

export function CurrencyField({ value, error, onChange }: CurrencyFieldProps) {
  const { mainCurrency } = useSettings()
  const choices = [mainCurrency, ...COMMON_CURRENCIES.filter((code) => code !== mainCurrency)]
  const [isOther, setIsOther] = useState(value !== undefined && !choices.includes(value))

  const change = (code: string) => onChange(code === mainCurrency ? undefined : code)

  return (
    <div className="flex flex-col gap-3">
      <Field
        label="Currency"
        hint={
          value === undefined
            ? undefined
            : `Then enter the total in ${mainCurrency} next to the amount.`
        }
        error={isOther ? undefined : error}
      >
        {(control) => (
          <Select
            {...control}
            value={isOther ? OTHER : (value ?? mainCurrency)}
            onChange={({ target }) => {
              setIsOther(target.value === OTHER)
              change(target.value === OTHER ? '' : target.value)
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
      {isOther ? (
        <CurrencyCodeField
          value={value ?? mainCurrency}
          onChange={(code) => change(code.trim().toUpperCase())}
          error={error}
        />
      ) : null}
    </div>
  )
}
