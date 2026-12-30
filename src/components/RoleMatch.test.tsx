import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RoleMatches } from '../types'
import { RoleMatch, type RoleSearch } from './RoleMatch'

const mock = vi.hoisted(() => ({ resumeSkills: vi.fn(), matchRoles: vi.fn() }))
vi.mock('../api/client', () => ({ api: mock }))

const result: RoleMatches = {
  postings: 120,
  fresh_days: 60,
  skills: ['Python', 'SQL'],
  last_checked_at: null,
  roles: [
    {
      key: 'backend',
      name: 'Backend developer',
      match: 62,
      strength: 'strong',
      needs_met: 55,
      skills_used: 70,
      postings: 30,
      have: ['Python', 'SQL'],
      missing: [{ skill: 'AWS or GCP', percent: 63 }],
      essential_missing: ['Docker'],
      open_count: 1,
      openings: [
        { id: 1, title: 'SDE 1', company: 'Example', location: 'Pune', url: 'https://example.com/1', age_days: 1, remote_unconfirmed: false },
      ],
      feed_titles: ['Backend'],
    },
  ],
}

function Harness(props: Partial<Parameters<typeof RoleMatch>[0]>): React.JSX.Element {
  const [search, setSearch] = useState<RoleSearch | null>(null)
  return <RoleMatch search={search} onSearch={setSearch} {...props} />
}
const pdf = new File(['%PDF-'], 'cv.pdf', { type: 'application/pdf' })

beforeEach(() => {
  vi.resetAllMocks()
  mock.resumeSkills.mockResolvedValue({ skills: ['Python', 'SQL'] })
  mock.matchRoles.mockResolvedValue(result)
})

it('turns a resume into ranked roles, real openings and an honest score', async () => {
  const user = userEvent.setup()
  const onUse = vi.fn().mockResolvedValue(undefined)
  render(<Harness onUse={onUse} />)
  await user.upload(screen.getByLabelText('Your resume (PDF)'), pdf)
  expect(await screen.findByRole('heading', { name: 'Backend developer' })).toBeInTheDocument()
  expect(mock.matchRoles).toHaveBeenCalledWith(['Python', 'SQL'], 'entry')
  expect(screen.getByLabelText('Your skills, comma separated')).toHaveValue('Python, SQL')
  expect(screen.getByText(/lower because most of them ask for Docker/)).toBeInTheDocument()
  expect(screen.getByText('62% · Strong match')).toBeInTheDocument()
  expect(screen.getByText(/It is not your chance of being\s+hired/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'SDE 1, Example' })).toHaveAttribute('href', 'https://example.com/1')
  await user.selectOptions(screen.getByLabelText('Your experience'), 'mid')
  await waitFor(() => expect(mock.matchRoles).toHaveBeenLastCalledWith(['Python', 'SQL'], 'mid'))
  await user.click(await screen.findByRole('button', { name: 'Show Backend developer jobs in Today' }))
  expect(onUse).toHaveBeenCalledWith(result.roles[0], { experience: 'mid', result })
})

it('explains a resume with no readable skills and still allows typing', async () => {
  const user = userEvent.setup()
  mock.resumeSkills.mockResolvedValue({ skills: [] })
  render(<Harness />)
  await user.upload(screen.getByLabelText('Your resume (PDF)'), pdf)
  expect(await screen.findByText(/No software skills were found/)).toBeInTheDocument()
  expect(mock.matchRoles).not.toHaveBeenCalled()
  await user.type(screen.getByLabelText('Your skills, comma separated'), 'Java')
  await user.click(screen.getByRole('button', { name: 'Find my roles' }))
  expect(await screen.findByRole('heading', { name: 'Backend developer' })).toBeInTheDocument()
})

it('says when there is nothing to compare with yet', async () => {
  const user = userEvent.setup()
  mock.matchRoles.mockResolvedValue({ ...result, roles: [], postings: 0 })
  render(<Harness onSignIn={vi.fn()} />)
  await user.upload(screen.getByLabelText('Your resume (PDF)'), pdf)
  expect(await screen.findByText(/Try again in two minutes/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Continue with Google' })).not.toBeInTheDocument()
})
