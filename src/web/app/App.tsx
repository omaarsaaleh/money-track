import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router'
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
                <Route element={<WithTabs />}>
                  <Route path="/" element={<OverviewScreen />} />
                  <Route path="/history" element={<HistoryScreen />} />
                  <Route path="/settings" element={<SettingsScreen />} />
                </Route>
                {/* Adding and editing fill the screen. */}
                <Route path="/add" element={<AddScreen />} />
                <Route path="/history/:id" element={<EditScreen />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ToastProvider>
          </HashRouter>
        </DataProvider>
      </ServicesProvider>
    </ErrorBoundary>
  )
}

function WithTabs() {
  return (
    <>
      <Outlet />
      <TabBar />
    </>
  )
}
