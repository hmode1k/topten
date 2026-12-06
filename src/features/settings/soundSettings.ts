import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'topten.volume'
const LEGACY_KEY = 'topten.sound' // the old on/off switch; 'off' means volume 0
const listeners = new Set<() => void>()

function clamp(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)))
}

function read(): number {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored !== null && stored.trim() !== '' && Number.isFinite(Number(stored))) return clamp(Number(stored))
    if (window.localStorage.getItem(LEGACY_KEY) === 'off') return 0
  } catch {
    // Storage can be blocked; fall through to the default.
  }
  return 100
}

let volume = read()

/** Sets the volume, 0 (silent) to 100 (full). Saved on this device. */
export function setVolume(next: number) {
  volume = clamp(next)
  try {
    window.localStorage.setItem(STORAGE_KEY, String(volume))
  } catch {
    // The setting still applies for this visit.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** The volume from 0 to 100. */
export function useVolume(): number {
  return useSyncExternalStore(subscribe, () => volume, () => 100)
}
