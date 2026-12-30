import type { FeedItem } from '../types'

export const splitList = (value: string): string[] => [
  ...new Set(
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  ),
]

export function postedText(days: number | null): string {
  if (days === null) return 'Posting date not given'
  if (days === 0) return 'Posted today'
  if (days === 1) return 'Posted yesterday'
  return `Posted ${days} days ago`
}

export function experienceText(item: Pick<FeedItem, 'level' | 'min_years'>): string {
  if (item.level === 'intern') return 'Internship'
  if (item.min_years !== null) return `Asks for ${item.min_years}+ years`
  return 'Experience not stated'
}

export function checkedText(value: string | null, now = Date.now()): string {
  if (!value) return 'not checked yet'
  const minutes = Math.max(0, Math.floor((now - new Date(value).getTime()) / 60_000))
  if (minutes < 1) return 'checked just now'
  if (minutes < 60) return `checked ${minutes} min ago`
  if (minutes < 48 * 60) return `checked ${Math.floor(minutes / 60)} h ago`
  return `checked ${Math.floor(minutes / 1440)} days ago`
}
