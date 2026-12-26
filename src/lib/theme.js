import { useSyncExternalStore } from 'react'

const KEY = 'unimanage-theme'
const system = matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set()

function read() {
  try {
    return localStorage.getItem(KEY) || 'light'
  } catch {
    return 'light'
  }
}
let mode = read()

const isDark = () => mode === 'dark' || (mode === 'system' && system.matches)
function apply() {
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light'
  listeners.forEach((listener) => listener())
}
system.addEventListener('change', apply)
apply()

export function setTheme(next) {
  mode = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // The choice still holds until the page is closed.
  }
  apply()
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** mode is 'light', 'dark' or 'system'; dark tells which one is on screen. */
export function useTheme() {
  return {
    mode: useSyncExternalStore(subscribe, () => mode),
    dark: useSyncExternalStore(subscribe, isDark),
    setMode: setTheme,
    toggle: () => setTheme(isDark() ? 'light' : 'dark'),
  }
}
