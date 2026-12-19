import { createContext, useContext, type ReactNode } from 'react'
import { createEntryService, type EntryService } from '../../core/services/entries'
import { createSettingsService, type SettingsService } from '../../core/services/settings'
import type { DataStorage } from '../../core/storage/repository'
import { localToday } from './today'

type Services = { storage: DataStorage; entries: EntryService; settings: SettingsService }

const ServicesContext = createContext<Services | null>(null)

export function createServices(storage: DataStorage): Services {
  const newId = () => crypto.randomUUID()
  const now = () => new Date()
  return {
    storage,
    entries: createEntryService({
      repository: storage.entries,
      getMainCurrency: async () => (await storage.settings.get()).mainCurrency,
      newId,
      now,
      today: localToday,
    }),
    settings: createSettingsService({
      entries: storage.entries,
      settings: storage.settings,
      newId,
      now,
    }),
  }
}

export function ServicesProvider(props: { services: Services; children: ReactNode }) {
  return <ServicesContext value={props.services}>{props.children}</ServicesContext>
}

export function useServices(): Services {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('useServices must be used inside ServicesProvider')
  return services
}
