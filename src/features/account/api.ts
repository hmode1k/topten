import { supabase } from '../../lib/supabase'

export type AccountDeletion = {
  /** When the account will be deleted, or null when no deletion is requested. */
  deleteAt: string | null
  /** False for accounts without a password (they type a word instead). */
  needsPassword: boolean
}

/** The word typed to confirm for accounts that have no password. */
export const CONFIRM_WORD = 'حذف'

export async function fetchAccountDeletion(): Promise<AccountDeletion> {
  const { data, error } = await supabase.rpc('get_account_deletion')
  if (error) throw new Error(error.message)
  const value = (data ?? {}) as { delete_at?: string | null; needs_password?: boolean }
  return { deleteAt: value.delete_at ?? null, needsPassword: value.needs_password !== false }
}

const ERROR_MESSAGES: Record<string, string> = {
  wrong_password: 'كلمة المرور غير صحيحة.',
  too_many_attempts: 'محاولات كثيرة خاطئة. جرّب بعد ربع ساعة.',
  'Sign in is required.': 'سجّل الدخول من جديد ثم حاول مرة أخرى.',
  'Guests cannot delete their account.': 'الحذف متاح للحسابات المسجلة فقط.',
  'Admin accounts cannot be deleted here.': 'لا يمكن حذف حساب المشرف من هنا.',
}

/** Checks the password on the server and starts the 7 day countdown. Returns the deletion time. */
export async function requestAccountDeletion(password: string): Promise<string> {
  const { data, error } = await supabase.rpc('request_account_deletion', { p_password: password })
  if (error) throw new Error(ERROR_MESSAGES[error.message] ?? 'تعذّر تنفيذ الطلب. جرّب مرة أخرى.')
  const value = (data ?? {}) as { delete_at?: string; error?: string }
  if (value.error) throw new Error(ERROR_MESSAGES[value.error] ?? 'تعذّر تنفيذ الطلب. جرّب مرة أخرى.')
  if (!value.delete_at) throw new Error('تعذّر تنفيذ الطلب. جرّب مرة أخرى.')
  return value.delete_at
}

export async function cancelAccountDeletion(): Promise<void> {
  const { error } = await supabase.rpc('cancel_account_deletion')
  if (error) throw new Error(ERROR_MESSAGES[error.message] ?? 'تعذّر إلغاء الحذف. جرّب مرة أخرى.')
}

/** A long date in Arabic, in Damascus time. */
export function formatDeletionDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar', { dateStyle: 'long', timeZone: 'Asia/Damascus' }).format(new Date(iso))
  } catch {
    return new Date(iso).toLocaleDateString()
  }
}
