import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { FeedItem, JobFeed as Feed } from '../types'
import { checkedText, experienceText, postedText } from '../utils/feed'
import { JobFeed } from './JobFeed'

const mock = vi.hoisted(() => ({
  feed: vi.fn(),
  refreshFeed: vi.fn(),
  saveFeedPreferences: vi.fn(),
  feedCaughtUp: vi.fn(),
  feedPosting: vi.fn(),
  saveFeedJob: vi.fn(),
  hideFeedJob: vi.fn(),
  unhideFeedJob: vi.fn(),
  unhideAllFeedJobs: vi.fn(),
}))
vi.mock('../api/client', () => ({ api: mock }))

const item: FeedItem = {
  id: 4,
  title: 'Backend Engineer',
  company: 'Example',
  location: 'Bengaluru',
  url: 'https://example.com/4',
  remote_unconfirmed: false,
  level: 'entry',
  min_years: 1,
  posted_at: '2026-12-28T00:00:00Z',
  age_days: 2,
  reposted_from: '2026-08-01T00:00:00Z',
  last_seen_at: '2026-12-30T00:00:00Z',
  is_new: true,
  verdict: {
    call: 'stretch',
    reasons: [
      { good: true, text: 'You have 2 of the 3 skills it mentions' },
      { good: false, text: 'Reposted, first listed 151 days ago' },
    ],
  },
  shown_skills: [
    { skill: 'Python', kind: 'project', label: 'me/orders', url: 'https://github.com/me/orders' },
    { skill: 'SQL', kind: 'listed', label: 'Your feed settings', url: '' },
  ],
  missing_skills: ['Kafka'],
  saved_job_id: null,
}
const data: Feed = {
  items: [item],
  total: 1,
  calls: { apply: 0, stretch: 1, skip: 0 },
  new_count: 1,
  too_old_count: 3,
  hidden_count: 0,
  known_skills: ['Python'],
  generated_at: '2026-12-30T10:00:00Z',
  preferences: {
    titles: [],
    skills: ['SQL'],
    locations: [],
    include_remote: true,
    experience: 'entry',
    max_age_days: 30,
  },
  configured: true,
  cities: ['Bengaluru', 'Pune'],
  sync: {
    refreshing: false,
    enabled: true,
    boards_total: 103,
    boards_checked: 103,
    boards_failing: 0,
    last_checked_at: new Date().toISOString(),
  },
}
const show = (): void => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <JobFeed />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  Object.values(mock).forEach((fn) => fn.mockReset().mockResolvedValue(undefined))
  mock.feed.mockResolvedValue(data)
  mock.refreshFeed.mockResolvedValue({ started: false })
})

it('shows real age, repost history and where each skill is evidenced', async () => {
  mock.feed.mockResolvedValue({ ...data, items: [{ ...item, verdict: null }] })
  show()
  const row = await screen.findByRole('article', { name: /Backend Engineer/ })
  expect(within(row).getByText('Posted 2 days ago')).toBeInTheDocument()
  expect(within(row).getByText(/Reposted, first listed/)).toBeInTheDocument()
  expect(within(row).getByRole('link', { name: 'me/orders' })).toHaveAttribute(
    'href',
    'https://github.com/me/orders',
  )
  expect(within(row).getByText('SQL').previousElementSibling).toHaveTextContent('no proof added yet')
  expect(within(row).getByText('Kafka')).toBeInTheDocument()
  expect(screen.getByText(/Left out 3 matching roles/)).toBeInTheDocument()
})

it('saves, hides with undo, and clears new labels through the loaded time', async () => {
  const user = userEvent.setup()
  show()
  await user.click(await screen.findByRole('button', { name: 'Save Backend Engineer at Example' }))
  await waitFor(() => expect(mock.saveFeedJob).toHaveBeenCalledWith(4))
  await user.click(await screen.findByRole('button', { name: /Not for me/ }))
  await user.click(await screen.findByRole('button', { name: 'Undo' }))
  await waitFor(() => expect(mock.unhideFeedJob).toHaveBeenCalledWith(4))
  await user.click(screen.getByRole('button', { name: 'I’m caught up' }))
  await waitFor(() => expect(mock.feedCaughtUp.mock.calls[0][0]).toBe('2026-12-30T10:00:00Z'))
})

it('opens settings for a first visit and saves cleaned preferences', async () => {
  mock.feed.mockResolvedValue({ ...data, configured: false, items: [], total: 0 })
  const user = userEvent.setup()
  show()
  const skills = await screen.findByLabelText('Your skills, comma separated')
  await user.clear(skills)
  await user.type(skills, 'Python, , Go')
  await user.click(screen.getByRole('checkbox', { name: 'Pune' }))
  await user.click(screen.getByRole('button', { name: 'Save feed settings' }))
  await waitFor(() =>
    expect(mock.saveFeedPreferences.mock.calls[0][0]).toEqual({
      ...data.preferences,
      skills: ['Python', 'Go'],
      locations: ['Pune'],
    }),
  )
})

it('shows the verdict with its reasons and filters by it', async () => {
  show()
  const row = await screen.findByRole('article', { name: /Backend Engineer/ })
  expect(within(row).getByText('A stretch')).toBeInTheDocument()
  expect(within(row).getByText('Reposted, first listed 151 days ago')).toBeInTheDocument()
  expect(within(row).getAllByText(/Reposted/)).toHaveLength(1)
  await userEvent.click(screen.getByRole('button', { name: 'Worth applying 0' }))
  await waitFor(() => expect(mock.feed).toHaveBeenLastCalledWith('best', 0, 'apply'))
})

it('still works with an API that does not send verdicts', async () => {
  mock.feed.mockResolvedValue({ ...data, calls: undefined, items: [{ ...item, verdict: undefined }] })
  show()
  await screen.findByRole('article', { name: /Backend Engineer/ })
  expect(screen.queryByRole('group', { name: 'Show' })).not.toBeInTheDocument()
})

it('explains a failed load and lets the user retry', async () => {
  mock.feed.mockRejectedValueOnce(new Error('Server unavailable'))
  show()
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('article', { name: /Backend Engineer/ })).toBeInTheDocument()
})

it('does not guess unknown facts', () => {
  expect(postedText(null)).toBe('Posting date not given')
  expect(experienceText({ level: 'unknown', min_years: null })).toBe('Experience not stated')
  expect(checkedText(null)).toBe('not checked yet')
})
