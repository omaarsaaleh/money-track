import { Field } from './Field'
import { TextInput } from './TextInput'

type CurrencyCodeFieldProps = {
  value: string
  onChange: (value: string) => void
  error?: string | undefined
}

/** For a currency that is not in the list. */
export function CurrencyCodeField({ value, onChange, error }: CurrencyCodeFieldProps) {
  return (
    <Field label="Currency code" hint="Three letters, for example JPY" error={error}>
      {(control) => (
        <TextInput
          {...control}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={3}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
        />
      )}
    </Field>
  )
}
