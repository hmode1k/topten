import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// True when the page was opened from a password reset link in an email. Read here, before the client below
// cleans the address, so the app can show the "new password" screen (see AuthContext).
export const openedFromRecoveryLink =
  typeof window !== 'undefined' && /[#&?]type=recovery(&|$)/.test(`${window.location.hash}${window.location.search}`)

// True when the page was opened from an email link that has expired or was already used. Supabase puts
// `error_code=otp_expired` in the address; read here for the same reason as above (see LinkExpiredNotice).
export const openedWithExpiredLink =
  typeof window !== 'undefined' && /[#&?]error_code=otp_expired(&|$)/.test(`${window.location.hash}${window.location.search}`)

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
