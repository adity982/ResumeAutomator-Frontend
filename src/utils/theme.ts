export type ThemeChoice = 'light' | 'dark' | 'system'

// index.html applies the same key before first paint, so keep the two in step.
export const THEME_KEY = 'resume-automator-theme'
const listeners = new Set<() => void>()
let current: ThemeChoice | null = null

const darkDevice = (): MediaQueryList | null =>
  typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null

function stored(): ThemeChoice {
  try {
    const value = window.localStorage.getItem(THEME_KEY)
    return value === 'dark' || value === 'system' ? value : 'light'
  } catch {
    return 'light'
  }
}

export const themeChoice = (): ThemeChoice => (current ??= stored())

export const isDark = (): boolean =>
  themeChoice() === 'dark' || (themeChoice() === 'system' && Boolean(darkDevice()?.matches))

function apply(): void {
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light'
  listeners.forEach((listener) => listener())
}

export function setTheme(choice: ThemeChoice): void {
  current = choice
  try {
    window.localStorage.setItem(THEME_KEY, choice)
  } catch {
    /* Storage may be blocked; the choice still applies to this tab. */
  }
  apply()
}

export function subscribeTheme(listener: () => void): () => void {
  const otherTab = (event: StorageEvent): void => {
    if (event.key !== THEME_KEY && event.key !== null) return
    current = null
    apply()
  }
  const device = darkDevice()
  listeners.add(listener)
  window.addEventListener('storage', otherTab)
  device?.addEventListener('change', apply)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', otherTab)
    device?.removeEventListener('change', apply)
  }
}
