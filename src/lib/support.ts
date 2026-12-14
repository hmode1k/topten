/** The support email shown in settings. Set VITE_SUPPORT_EMAIL (for example support@yourdomain); empty hides it. */
export const SUPPORT_EMAIL = ((import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) ?? '').trim()
