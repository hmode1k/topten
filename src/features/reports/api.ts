import { supabase } from '../../lib/supabase'

export type ReportKind = 'wrong_answer' | 'bug' | 'account' | 'other'

export const REPORT_KINDS: Array<{ id: ReportKind; label: string }> = [
  { id: 'wrong_answer', label: 'إجابة خاطئة أو ناقصة' },
  { id: 'bug', label: 'مشكلة تقنية' },
  { id: 'account', label: 'مشكلة في الحساب' },
  { id: 'other', label: 'أخرى' },
]

export const MAX_SCREENSHOT_BYTES = 3 * 1024 * 1024
export const SCREENSHOT_TYPES = ['image/png', 'image/jpeg', 'image/webp']

const ERROR_MESSAGES: Record<string, string> = {
  'Daily report limit reached.': 'وصلت إلى الحد اليومي للبلاغات. جرّب غداً.',
  'The email address is not valid.': 'البريد الإلكتروني غير صالح.',
  'Sign in is required.': 'تعذّر إرسال البلاغ. أعد فتح اللعبة وحاول مرة أخرى.',
}

export type ReportInput = {
  kind: ReportKind
  title: string
  message: string
  /** Only used for guests; an account's own email is added on the server. */
  contactEmail: string
  screenshot: File | null
  userId: string
}

/** Uploads the screenshot (if any) into the player's own folder, then saves the report. */
export async function submitReport(input: ReportInput): Promise<void> {
  let screenshotPath: string | null = null
  if (input.screenshot) {
    const extension = input.screenshot.type === 'image/png' ? 'png' : input.screenshot.type === 'image/webp' ? 'webp' : 'jpg'
    screenshotPath = `${input.userId}/${crypto.randomUUID()}.${extension}`
    const { error: uploadError } = await supabase.storage
      .from('report-screenshots')
      .upload(screenshotPath, input.screenshot, { contentType: input.screenshot.type })
    if (uploadError) throw new Error('تعذّر رفع الصورة. جرّب صورة أخرى أو أرسل البلاغ بدونها.')
  }

  const { error } = await supabase.rpc('create_report', {
    p_kind: input.kind,
    p_title: input.title,
    p_message: input.message,
    p_contact_email: input.contactEmail.trim() || null,
    p_screenshot_path: screenshotPath,
    p_page: window.location.pathname,
    p_user_agent: navigator.userAgent,
  })
  if (error) throw new Error(ERROR_MESSAGES[error.message] ?? error.message)
}
