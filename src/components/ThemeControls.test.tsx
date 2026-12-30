import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setTheme, THEME_KEY } from '../utils/theme'
import { AppearancePanel, ThemeToggle } from './ThemeControls'

// This jsdom setup has no localStorage, so use a small stand-in.
const store = new Map<string, string>()
const setItem = vi.fn((key: string, value: string) => void store.set(key, value))

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: (key: string) => store.get(key) ?? null, setItem })
  setTheme('light')
})
afterEach(() => vi.unstubAllGlobals())

it('keeps the header switch and settings in step and saves the choice', async () => {
  render(
    <>
      <ThemeToggle />
      <AppearancePanel />
    </>,
  )
  expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked()
  await userEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
  expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked()
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  expect(store.get(THEME_KEY)).toBe('dark')
  await userEvent.click(screen.getByRole('radio', { name: 'Light' }))
  expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeInTheDocument()
})

it('follows a change made in another tab', () => {
  render(<ThemeToggle />)
  store.set(THEME_KEY, 'dark')
  act(() => void window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY })))
  expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument()
})

it('still switches when storage is blocked', async () => {
  setItem.mockImplementationOnce(() => {
    throw new Error('blocked')
  })
  render(<ThemeToggle />)
  await userEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
})
