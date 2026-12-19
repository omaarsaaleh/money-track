import { Screen } from '../../ui'
import { BackLink } from './BackLink'
import { BackupCard } from './BackupCard'
import { CurrencySetting } from './CurrencySetting'
import { ListsCard } from './ListsCard'
import { MonthStartSetting } from './MonthStartSetting'
import { SettingsCard } from './SettingsCard'

export default function SettingsScreen() {
  return (
    <Screen title="Settings" back={<BackLink />}>
      <BackupCard />
      <SettingsCard title="Currency and month">
        <CurrencySetting />
        <MonthStartSetting />
      </SettingsCard>
      <ListsCard />
    </Screen>
  )
}
