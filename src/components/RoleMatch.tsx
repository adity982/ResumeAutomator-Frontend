import { useState } from 'react'
import { api } from '../api/client'
import type { FeedPreferences, MatchedRole, RoleMatches } from '../types'
import { postedText, splitList } from '../utils/feed'
import { Button } from './Button'
import { Panel } from './Panel'
import { StatusMessage } from './StatusMessage'

export interface RoleSearch {
  experience: FeedPreferences['experience']
  result: RoleMatches
}

const strengths = { strong: 'Strong match', partial: 'Partial match', low: 'Low match' } as const
const SHOWN = 5
const roleCount = (count: number): string => `${count} ${count === 1 ? 'opening' : 'openings'}`

export function RoleMatch({
  search,
  onSearch,
  onSignIn,
  onUse,
}: {
  search: RoleSearch | null
  onSearch: (search: RoleSearch) => void
  /** Offered to visitors. Signed-in users get onUse instead. */
  onSignIn?: () => void
  onUse?: (role: MatchedRole, search: RoleSearch) => Promise<void>
}): React.JSX.Element {
  const [skills, setSkills] = useState(search?.result.skills.join(', ') ?? '')
  const [experience, setExperience] = useState(search?.experience ?? 'entry')
  const [busy, setBusy] = useState<'' | 'resume' | 'match' | 'use'>('')
  const [error, setError] = useState<string | null>(null)
  const result = search?.result
  const field = 'mt-1 min-h-11 w-full rounded-lg border border-ink-300 px-3'

  const run = async (step: 'resume' | 'match' | 'use', work: () => Promise<void>): Promise<void> => {
    setBusy(step)
    setError(null)
    try {
      await work()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy('')
    }
  }
  const match = async (list: string[], level = experience): Promise<void> => {
    onSearch({ experience: level, result: await api.matchRoles(list, level) })
  }
  const read = (file: File): Promise<void> =>
    run('resume', async () => {
      const found = (await api.resumeSkills(file)).skills
      if (!found.length)
        throw new Error('No software skills were found in that PDF. Type your skills below instead.')
      setSkills(found.join(', '))
      await match(found)
    })

  return (
    <div className="space-y-5">
      <Panel>
        <form
          className="grid gap-5 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault()
            void run('match', () => match(splitList(skills)))
          }}
        >
          <label className="text-sm font-medium text-ink-700">
            Your experience
            <select
              className={field}
              value={experience}
              disabled={busy !== ''}
              onChange={(event) => {
                const level = event.target.value as FeedPreferences['experience']
                setExperience(level)
                if (result) void run('match', () => match(splitList(skills), level))
              }}
            >
              <option value="entry">Fresher, up to 2 years</option>
              <option value="mid">Up to 4 years</option>
              <option value="any">5 years or more</option>
            </select>
          </label>
          <label className="text-sm font-medium text-ink-700">
            Your resume (PDF)
            <input
              className={`${field} py-2`}
              type="file"
              accept="application/pdf,.pdf"
              disabled={busy !== ''}
              aria-describedby="resume-privacy"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = '' // Lets the same file be chosen again after an edit.
                if (file) void read(file)
              }}
            />
          </label>
          <p id="resume-privacy" className="text-sm leading-6 text-ink-600 md:col-span-2">
            Your resume is read once to find your skills, then discarded. It is not saved.
          </p>
          <label className="text-sm font-medium text-ink-700 md:col-span-2">
            Your skills, comma separated
            <input
              className={field}
              value={skills}
              maxLength={1500}
              disabled={busy !== ''}
              placeholder="Upload a resume, or type: Python, React, PostgreSQL"
              onChange={(event) => setSkills(event.target.value)}
            />
          </label>
          <div className="md:col-span-2">
            <Button type="submit" busy={busy === 'match'} disabled={busy !== '' || !splitList(skills).length}>
              {result ? 'Match again' : 'Find my roles'}
            </Button>
          </div>
        </form>
        {(busy === 'resume' || busy === 'match') && (
          <p role="status" className="mt-4 text-sm text-ink-600">
            {busy === 'resume' ? 'Reading your resume' : 'Comparing your skills with open jobs'}… The
            first visit in a while can take up to a minute while the server wakes up.
          </p>
        )}
        <div className="mt-4">
          <StatusMessage message={error} tone="error" />
        </div>
      </Panel>
      {result && (
        <Panel
          title={result.roles.length ? 'Your best-fitting roles' : 'No matching roles'}
          description={
            result.roles.length
              ? `Compared with ${result.postings} open software jobs on employers’ own job boards.`
              : result.postings
                ? 'None of the open jobs ask for these skills. Check the list above for anything missing.'
                : 'The job boards are being read for the first time in a while. Try again in two minutes.'
          }
        >
          {result.roles.length > 0 && (
            <p className="mt-4 max-w-[75ch] text-sm leading-6 text-ink-700">
              The match shows how well your skills fit each role. It is not your chance of being
              hired: that also depends on your interviews, other applicants and the employer, which a
              resume can’t show.
            </p>
          )}
          <ol className="role-list">
            {result.roles.slice(0, SHOWN).map((role) => (
              <li key={role.key}>
                <article aria-labelledby={`role-${role.key}`}>
                  <div className="role-heading">
                    <h3 id={`role-${role.key}`}>{role.name}</h3>
                    <p data-strength={role.strength}>
                      {role.match}% · {strengths[role.strength]}
                    </p>
                  </div>
                  <div className="role-meter" data-strength={role.strength} aria-hidden="true">
                    <span style={{ width: `${role.match}%` }} />
                  </div>
                  <p className="mt-3 text-sm leading-6 text-ink-600">
                    You meet {role.needs_met}% of what these jobs ask for, and they use{' '}
                    {role.skills_used}% of what you know. Based on {role.postings} jobs.
                    {role.essential_missing.length > 0 &&
                      ` The score is lower because most of them ask for ${role.essential_missing.join(', and ')}.`}
                  </p>
                  <dl className="feed-skills">
                    {role.have.length > 0 && (
                      <div>
                        <dt>You have</dt>
                        <dd>{role.have.join(', ')}</dd>
                      </div>
                    )}
                    {role.missing.length > 0 && (
                      <div>
                        <dt>Worth learning</dt>
                        <dd>
                          {role.missing
                            .map((item) => `${item.skill} (in ${item.percent}% of jobs)`)
                            .join(', ')}
                        </dd>
                      </div>
                    )}
                  </dl>
                  {role.open_count > 0 ? (
                    <>
                      <p className="mt-4 text-sm font-medium text-ink-900">
                        {roleCount(role.open_count)} that may suit your experience, posted in the last{' '}
                        {result.fresh_days} days
                      </p>
                      <ul className="mt-2 space-y-2 text-sm leading-6">
                        {role.openings.map((job) => (
                          <li key={job.id}>
                            <a className="underline" href={job.url} target="_blank" rel="noreferrer">
                              {job.title}, {job.company}
                            </a>{' '}
                            <span className="text-ink-600">
                              {job.location}. {postedText(job.age_days)}.
                              {job.remote_unconfirmed && ' It doesn’t say whether it accepts India.'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="mt-4 text-sm text-ink-700">
                      No recent openings at your experience level right now.
                    </p>
                  )}
                  {onUse && search && (
                    <Button
                      className="mt-4"
                      variant="secondary"
                      disabled={busy !== ''}
                      aria-label={`Show ${role.name} jobs in Today`}
                      onClick={() => void run('use', () => onUse(role, search))}
                    >
                      Show these in Today
                    </Button>
                  )}
                </article>
              </li>
            ))}
          </ol>
          {onSignIn && result.roles.length > 0 && (
            <div className="mt-6 border-t border-ink-200 pt-5">
              <p className="text-sm leading-6 text-ink-700">
                Sign in to get these roles as a daily feed and prepare applications for them.
              </p>
              <Button className="mt-3" onClick={onSignIn}>
                Continue with Google
              </Button>
            </div>
          )}
        </Panel>
      )}
    </div>
  )
}
