import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './auth/AuthContext'
import { HeartsProvider } from './features/hearts/HeartsContext'
import ConfigErrorScreen from './components/ConfigErrorScreen'
import { supabaseConfigError } from './lib/supabase'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {supabaseConfigError ? (
      <ConfigErrorScreen />
    ) : (
      <AuthProvider>
        <HeartsProvider>
          <App />
        </HeartsProvider>
      </AuthProvider>
    )}
  </StrictMode>,
)
