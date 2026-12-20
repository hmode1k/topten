import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getCaptchaToken } from '../lib/captcha'
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '../lib/errors'
import { openedFromRecoveryLink, supabase } from '../lib/supabase'

type AuthContextValue = {
  user: User | null
  loading: boolean
  /** True while the player, who came from a password reset link, still has to choose a new password. */
  passwordRecovery: boolean
  /** Ends the "choose a new password" step (after saving it, or after cancelling). */
  finishPasswordRecovery: () => void
  /** Set when the automatic guest sign-in failed (no connection, failed check); the player can try again. */
  guestError: string
  retryGuest: () => void
}

function sameUser(a: User | null, b: User | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return a.id === b.id && a.updated_at === b.updated_at && a.is_anonymous === b.is_anonymous && a.email === b.email
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  // The reset link signs the player in with a temporary session; this remembers they still need a new password.
  const [recoveryStarted, setRecoveryStarted] = useState(openedFromRecoveryLink)
  // Visitors without an account are signed in as a guest automatically, so the game opens straight away.
  const [guestError, setGuestError] = useState('')
  const guestInFlight = useRef(false)

  const createGuest = useCallback(async () => {
    if (guestInFlight.current) return
    guestInFlight.current = true
    setGuestError('')
    try {
      const captchaToken = await getCaptchaToken()
      const { error } = await supabase.auth.signInAnonymously({ options: { captchaToken } })
      if (error) throw error
    } catch (error) {
      console.error('Could not sign in as a guest:', error)
      setGuestError(isNetworkError(error) ? NETWORK_ERROR_MESSAGE : 'تعذّر بدء اللعب الآن. أعد المحاولة بعد قليل.')
    } finally {
      guestInFlight.current = false
    }
  }, [])

  // No saved session once the check has finished (first visit, or after signing out): start a guest session.
  useEffect(() => {
    if (!loading && user === null && !guestError) void createGuest()
  }, [loading, user, guestError, createGuest])

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) console.error('Could not restore the Supabase session:', error.message)
      setUser(data.session?.user ?? null)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session: Session | null) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryStarted(true)
      if (event === 'SIGNED_OUT') setRecoveryStarted(false)
      // Refreshing the token (for example when the tab is opened again) hands over a new object for the same
      // person; keep the old one so screens do not reload for nothing.
      setUser((previous) => sameUser(previous, session?.user ?? null) ? previous : session?.user ?? null)
      setLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    // Still "loading" while the automatic guest sign-in runs, so no screen flashes without a player.
    loading: loading || (user === null && !guestError),
    guestError,
    retryGuest: () => { void createGuest() },
    // Without a signed-in player (for example the link had expired) there is nothing to set a password for.
    passwordRecovery: recoveryStarted && user !== null,
    finishPasswordRecovery: () => setRecoveryStarted(false),
  }), [user, loading, recoveryStarted, guestError, createGuest])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
