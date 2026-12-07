import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './auth/AuthContext'
import { AvatarProvider } from './features/avatars/AvatarContext'
import { HeartsProvider } from './features/hearts/HeartsContext'
import ErrorBoundary from './components/ErrorBoundary'
import OfflineBanner from './components/OfflineBanner'
import ConfigErrorScreen from './components/ConfigErrorScreen'
import { supabaseConfigError } from './lib/supabase'
import './mobile.css'

// /admin is a separate page (its own sign-in, no guest account, no hearts). It loads only when opened.
const AdminApp = lazy(() => import('./admin/AdminApp'))
const isAdminPage = /^\/admin(\/|$)/.test(window.location.pathname)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {supabaseConfigError ? (
      <ConfigErrorScreen />
    ) : isAdminPage ? (
      <ErrorBoundary>
        <Suspense fallback={null}>
          <AdminApp />
        </Suspense>
      </ErrorBoundary>
    ) : (
      <AuthProvider>
        <HeartsProvider>
          <AvatarProvider>
            <ErrorBoundary>
              <OfflineBanner />
              <App />
            </ErrorBoundary>
          </AvatarProvider>
        </HeartsProvider>
      </AuthProvider>
    )}
  </StrictMode>,
)
