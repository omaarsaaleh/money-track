import { useSettings, useSettingsActions } from '../../hooks'
import { Field, Select } from '../../ui'
import { useSave } from './useSave'

const DAYS = Array.from({ length: 31 }, (_, index) => index + 1)

export function MonthStartSetting() {
  const { monthStartDay } = useSettings()
  const { setMonthStartDay } = useSettingsActions()
  const { save, error } = useSave()

  return (
    <Field
      label="Month starts on"
      hint="For example, the day you get paid. In a shorter month, it starts on the last day."
      error={error}
    >
      {(control) => (
        <Select
          {...control}
          value={monthStartDay}
          onChange={(event) => {
            const day = Number(event.target.value)
            void save(() => setMonthStartDay(day))
          }}
        >
          {DAYS.map((day) => (
            <option key={day} value={day}>
              {ordinal(day)}
            </option>
          ))}
        </Select>
      )}
    </Field>
  )
}

const ordinalRules = new Intl.PluralRules('en', { type: 'ordinal' })
const ENDINGS: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'st', two: 'nd', few: 'rd' }

/** "1st", "2nd", "11th" */
function ordinal(day: number): string {
  return `${day}${ENDINGS[ordinalRules.select(day)] ?? 'th'}`
}
