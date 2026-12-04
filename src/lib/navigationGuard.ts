// Shared bookkeeping for screens that trap the browser's back button (the unfinished challenge and the
// rewarded ad). Without it, two screens answering the same back press would fight each other.

let programmaticBacks = 0
let modalGuards = 0
const handledPops = new WeakSet<Event>()

/** Call right before history.back() is run by our own code, so it is not mistaken for the player's back press. */
export function markProgrammaticBack() {
  programmaticBacks += 1
}

/** True when this popstate was caused by our own history.back(). Safe to ask from several listeners. */
export function isProgrammaticPop(event: Event): boolean {
  if (handledPops.has(event)) return true
  if (programmaticBacks > 0) {
    programmaticBacks -= 1
    handledPops.add(event)
    return true
  }
  return false
}

/** A modal that handles the back button itself is open; screens underneath should leave it alone. */
export function registerModalGuard(): () => void {
  modalGuards += 1
  return () => { modalGuards -= 1 }
}

export function hasModalGuard(): boolean {
  return modalGuards > 0
}
