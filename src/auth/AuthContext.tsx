import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getCaptchaToken } from '../lib/captcha'
import { openedFromRecoveryLink, supabase } from '../lib/supabase'

type AuthContextValue = {
  user: User | null
  loading: boolean
  /** True while the player, who came from a password reset link, still has to choose a new password. */
  passwordRecovery: boolean
  /** Ends the "choose a new password" step (after saving it, or after cancelling). */
  finishPasswordRecovery: () => void
  continueAsGuest: () => Promise<void>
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
    loading,
    // Without a signed-in player (for example the link had expired) there is nothing to set a password for.
    passwordRecovery: recoveryStarted && user !== null,
    finishPasswordRecovery: () => setRecoveryStarted(false),
    continueAsGuest: async () => {
      const captchaToken = await getCaptchaToken()
      const { error } = await supabase.auth.signInAnonymously({ options: { captchaToken } })
      if (error) throw error
    },
  }), [user, loading, recoveryStarted])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
