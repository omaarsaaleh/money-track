import { HashRouter, Navigate, Route, Routes } from 'react-router'
import AddScreen from '../features/add-entry/AddScreen'
import EditScreen from '../features/add-entry/EditScreen'
import HistoryScreen from '../features/history/HistoryScreen'
import OverviewScreen from '../features/overview/OverviewScreen'
import SettingsScreen from '../features/settings/SettingsScreen'
import { DataProvider } from '../hooks/data'
import { ServicesProvider, type createServices } from '../hooks/services'
import { ToastProvider } from '../ui'
import { ErrorBoundary, StorageError } from './ErrorBoundary'
import { ScrollToTop } from './ScrollToTop'
import { TabBar } from './TabBar'

/**
 * Screens are not loaded on demand. An update removes the old files, so a page that was already
 * open could no longer load them. Together they add only about 30 kB.
 */
export function App({ services }: { services: ReturnType<typeof createServices> }) {
  return (
    <ErrorBoundary>
      <ServicesProvider services={services}>
        <DataProvider loading={null} failed={<StorageError />}>
          <HashRouter>
            <ToastProvider>
              <ScrollToTop />
              <Routes>
                <Route path="/" element={<AddScreen />} />
                <Route path="/history" element={<HistoryScreen />} />
                <Route path="/history/:id" element={<EditScreen />} />
                <Route path="/overview" element={<OverviewScreen />} />
                <Route path="/settings" element={<SettingsScreen />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <TabBar />
            </ToastProvider>
          </HashRouter>
        </DataProvider>
      </ServicesProvider>
    </ErrorBoundary>
  )
}
