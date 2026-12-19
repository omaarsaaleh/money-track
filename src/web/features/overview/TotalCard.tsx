import { formatAmount } from '../../hooks'
import { Amount } from '../../ui'

type TotalCardProps = {
  label: string
  spent: number
  income: number
  /** Left out when filters are on, because income minus part of the spending means nothing. */
  left: number | undefined
  /** Says how much of the total is dated after today, if any. */
  later: string | undefined
  /** Left out when there is nothing older to compare with. */
  comparison: string | undefined
  currency: string
}

export function TotalCard({
  label,
  spent,
  income,
  left,
  later,
  comparison,
  currency,
}: TotalCardProps) {
  return (
    <section>
      <p className="text-label text-muted">{label}</p>
      <p>
        <Amount size="hero" text={formatAmount(spent, currency)} currency={currency} />
      </p>
      {later ? <p className="mt-1 text-label text-muted">{later}</p> : null}
      {comparison ? <p className="mt-1 text-label text-muted">{comparison}</p> : null}
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
        <Figure label="Income" amount={formatAmount(income, currency)} />
        {left === undefined ? null : <Figure label="Left" amount={formatAmount(left, currency)} />}
      </dl>
    </section>
  )
}

function Figure({ label, amount }: { label: string; amount: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-label text-muted">{label}</dt>
      <dd>
        <Amount text={amount.replace('-', '−')} />
      </dd>
    </div>
  )
}
