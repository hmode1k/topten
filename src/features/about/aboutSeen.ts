// Remembers (in this browser only) that the "about the game" popup was already shown.
const KEY = 'topten-about-seen'

export function hasSeenAbout(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function markAboutSeen(): void {
  try {
    window.localStorage.setItem(KEY, '1')
  } catch {
    /* storage blocked: the popup may show again next time, which is harmless */
  }
}
