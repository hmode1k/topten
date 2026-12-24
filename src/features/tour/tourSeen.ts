// Remembers that the guided tour has been shown, so it opens by itself only on the first visit.
// localStorage can be missing or blocked (private mode), so every access is wrapped; the in-memory flag keeps the tour
// from opening again in the same visit when saving does not work.
const KEY = 'topten.homeTour.v1'
let seenThisVisit = false

export function hasSeenTour(): boolean {
  if (seenThisVisit) return true
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function markTourSeen(): void {
  seenThisVisit = true
  try {
    window.localStorage.setItem(KEY, '1')
  } catch {
    // Not saved; the tour may open again on the next visit, which is harmless.
  }
}
