import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './auth/AuthContext'
import { HeartsProvider } from './features/hearts/HeartsContext'
import ErrorBoundary from './components/ErrorBoundary'
import OfflineBanner from './components/OfflineBanner'
import ConfigErrorScreen from './components/ConfigErrorScreen'
import { supabaseConfigError } from './lib/supabase'
import './mobile.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {supabaseConfigError ? (
      <ConfigErrorScreen />
    ) : (
      <AuthProvider>
        <HeartsProvider>
          <ErrorBoundary>
            <OfflineBanner />
            <App />
          </ErrorBoundary>
        </HeartsProvider>
      </AuthProvider>
    )}
  </StrictMode>,
)
