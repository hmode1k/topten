import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// Set when the .env values are missing. main.tsx shows a friendly screen instead of crashing.
export const supabaseConfigError =
  !supabaseUrl || !supabasePublishableKey
    ? 'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local (see .env.example)'
    : null

if (supabaseConfigError) console.error(supabaseConfigError)

// The placeholders are never used for real requests: the app does not render when config is missing.
export const supabase = createClient(
  supabaseUrl || 'https://missing-config.invalid',
  supabasePublishableKey || 'missing-config',
)
