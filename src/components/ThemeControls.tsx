import { useTheme } from '../hooks/useTheme'
import { setTheme, type ThemeChoice } from '../utils/theme'
import { Panel } from './Panel'

export function ThemeToggle(): React.JSX.Element {
  const { dark } = useTheme()
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={label}
      title={label}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
          </>
        ) : (
          <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
        )}
      </svg>
    </button>
  )
}

const options: Array<[ThemeChoice, string]> = [
  ['light', 'Light'],
  ['dark', 'Dark'],
  ['system', 'Match my device'],
]

export function AppearancePanel(): React.JSX.Element {
  const { choice } = useTheme()
  return (
    <Panel title="Appearance" description="Saved in this browser only.">
      <fieldset className="flex flex-wrap gap-x-8 gap-y-2">
        <legend className="sr-only">Colour theme</legend>
        {options.map(([value, label]) => (
          <label key={value} className="flex min-h-11 items-center gap-2 text-sm text-ink-700">
            <input
              type="radio"
              name="theme"
              value={value}
              checked={choice === value}
              onChange={() => setTheme(value)}
            />
            {label}
          </label>
        ))}
      </fieldset>
    </Panel>
  )
}
