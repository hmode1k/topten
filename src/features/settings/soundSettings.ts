import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'topten.sound'
const listeners = new Set<() => void>()

function read(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    return true // storage can be blocked; sound is on by default
  }
}

let enabled = read()

export function setSoundEnabled(next: boolean) {
  enabled = next
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off')
  } catch {
    // The setting still applies for this visit.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useSoundEnabled(): boolean {
  return useSyncExternalStore(subscribe, () => enabled, () => true)
}
