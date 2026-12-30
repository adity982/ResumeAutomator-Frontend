import { useSyncExternalStore } from 'react'
import { isDark, subscribeTheme, themeChoice, type ThemeChoice } from '../utils/theme'

export function useTheme(): { choice: ThemeChoice; dark: boolean } {
  return {
    choice: useSyncExternalStore(subscribeTheme, themeChoice),
    dark: useSyncExternalStore(subscribeTheme, isDark),
  }
}
