import type { ReactNode } from 'react'
import { Card } from '../../ui'

/** A card with an optional explanation under its title. */
export function SettingsCard(props: { title: string; about?: string; children: ReactNode }) {
  return (
    <Card title={props.title}>
      <div className={`flex flex-col gap-4 ${props.about ? '' : 'pt-1'}`}>
        {props.about ? <p className="text-label text-pretty text-muted">{props.about}</p> : null}
        {props.children}
      </div>
    </Card>
  )
}
