import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createDexieStorage } from '../../core/storage/dexie'
import { createServices } from '../hooks/services'
import '../styles/tokens.css'
import { App } from './App'

// Asks the browser not to clear the data when the phone runs low on space.
void navigator.storage?.persist?.()

const root = document.getElementById('root')
if (!root) throw new Error('The #root element is missing')

createRoot(root).render(
  <StrictMode>
    <App services={createServices(createDexieStorage())} />
  </StrictMode>,
)
