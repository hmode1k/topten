import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { CAPTCHA_ERROR_MESSAGE } from '../lib/captcha'
import { useCaptcha } from '../lib/useCaptcha'
import { checkIsAdmin, listCategories, type AdminCategory } from './api'
import SuggestionsSection from './SuggestionsSection'
import CatalogSection from './CatalogSection'
import DailySection from './DailySection'
import PlayersSection from './PlayersSection'
import './admin.css'

type Access = 'loading' | 'signed-out' | 'denied' | 'admin'

// The game's page is locked (html/body overflow hidden), so the admin page scrolls inside its own full-screen box.
export default function AdminApp() {
  return (
    <div className="admin-scroll">
      <AdminContent />
    </div>
  )
}

function HomeLink() {
  return <a className="admin-btn admin-home" href="/">🏠 الرئيسية</a>
}

function AdminContent() {
  const [session, setSession] = useState<Session | null>(null)
  const [access, setAccess] = useState<Access>('loading')
  const [tab, setTab] = useState<'suggestions' | 'catalog' | 'daily' | 'players'>('suggestions')
  const [categories, setCategories] = useState<AdminCategory[]>([])

  useEffect(() => {
    document.title = 'Top10 — Admin'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  // Coming back to the tab makes Supabase hand over a refreshed session object for the same person; only a
  // different person (or signing out) should reset the page, otherwise whatever was being typed is lost.
  const signedInUserId = session && !session.user.is_anonymous ? session.user.id : null

  useEffect(() => {
    if (!signedInUserId) {
      setAccess('signed-out')
      return
    }
    setAccess('loading')
    checkIsAdmin().then((ok) => setAccess(ok ? 'admin' : 'denied')).catch(() => setAccess('denied'))
  }, [signedInUserId])

  const reloadCategories = useCallback(async () => {
    try {
      setCategories(await listCategories())
    } catch {
      /* the sections show their own errors */
    }
  }, [])

  useEffect(() => {
    if (access === 'admin') void reloadCategories()
  }, [access, reloadCategories])

  if (access === 'loading') return <main className="admin-page"><p className="admin-hint">جارٍ التحميل...</p></main>
  if (access === 'signed-out') return <SignIn />
  if (access === 'denied') {
    return (
      <main className="admin-page">
        <h1>غير مسموح</h1>
        <p>هذا الحساب ليس لديه صلاحية الإدارة.</p>
        <div className="admin-actions">
          <HomeLink />
          <button className="admin-btn" onClick={() => void supabase.auth.signOut()}>تسجيل الخروج</button>
        </div>
      </main>
    )
  }

  return (
    <main className="admin-page">
      <header className="admin-top">
        <h1>لوحة التحكم</h1>
        <div className="admin-actions admin-actions--top">
          <HomeLink />
          <button className="admin-btn" onClick={() => void supabase.auth.signOut()}>خروج</button>
        </div>
      </header>
      <nav className="admin-tabs">
        <button className={tab === 'suggestions' ? 'is-active' : ''} onClick={() => setTab('suggestions')}>الاقتراحات</button>
        <button className={tab === 'catalog' ? 'is-active' : ''} onClick={() => setTab('catalog')}>التحديات والفئات</button>
        <button className={tab === 'daily' ? 'is-active' : ''} onClick={() => setTab('daily')}>اليومية</button>
        <button className={tab === 'players' ? 'is-active' : ''} onClick={() => setTab('players')}>اللاعبون</button>
      </nav>
      {tab === 'suggestions' && <SuggestionsSection categories={categories} onChanged={reloadCategories} />}
      {tab === 'catalog' && <CatalogSection categories={categories} onChanged={reloadCategories} />}
      {tab === 'daily' && <DailySection categories={categories} />}
      {tab === 'players' && <PlayersSection />}
    </main>
  )
}

function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const captcha = useCaptcha('admin-sign-in')
  const waiting = captcha.status === 'loading'

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    const captchaToken = captcha.consume()
    if (captcha.status !== 'off' && !captchaToken) {
      setError(CAPTCHA_ERROR_MESSAGE)
      setBusy(false)
      return
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(), password, options: captchaToken ? { captchaToken } : undefined,
    })
    if (signInError) setError('البريد أو كلمة السر غير صحيحة.')
    setBusy(false)
  }

  return (
    <main className="admin-page admin-page--narrow">
      <h1>دخول الإدارة</h1>
      <p><HomeLink /></p>
      <form className="admin-form" onSubmit={(e) => void submit(e)}>
        <label>البريد الإلكتروني<input type="email" dir="ltr" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>كلمة السر<input type="password" dir="ltr" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {captcha.status !== 'off' && <div className="captcha-slot" ref={captcha.slotRef} />}
        {captcha.stalled && (
          <p className="admin-hint">
            التحقق يستغرق وقتاً أطول من المعتاد. تأكد من الاتصال، ثم{' '}
            <button className="admin-btn" onClick={captcha.retry} type="button">حاول مجدداً</button>
          </p>
        )}
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button type="submit" className="admin-btn admin-btn--green" disabled={busy || waiting}>{busy ? '...' : waiting ? 'جارٍ التحقق…' : 'دخول'}</button>
      </form>
    </main>
  )
}
