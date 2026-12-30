import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import type { FeedItem } from '../types'
import { experienceText, postedText } from '../utils/feed'
import { Button } from './Button'
import { StatusMessage } from './StatusMessage'

const calls = {
  apply: 'Worth applying',
  stretch: 'A stretch',
  skip: 'Probably skip',
} as const

const sources = {
  project: 'your project',
  achievement: 'your achievement',
  resume: 'your resume',
} as const

export function FeedRow({
  item,
  busy,
  onSave,
  onHide,
}: {
  item: FeedItem
  busy: boolean
  onSave: () => void
  onHide: () => void
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  // A skill the user typed in is a match, but it is not proof.
  const proven = item.shown_skills.filter((entry) => entry.kind !== 'listed')
  const listed = item.shown_skills.filter((entry) => entry.kind === 'listed')
  const posting = useQuery({
    queryKey: ['feed-posting', item.id],
    queryFn: () => api.feedPosting(item.id),
    enabled: open,
  })
  return (
    <article className="job-row" aria-labelledby={`feed-${item.id}`}>
      <h3 id={`feed-${item.id}`}>
        {item.title}
        {item.is_new && <span className="feed-label">New</span>}
      </h3>
      <p className="mt-1 text-sm text-ink-600">
        {item.company} · {item.location || 'Location not given'}
      </p>
      <div className="feed-facts">
        {/* The verdict already lists age, reposts and remote doubts as reasons. */}
        {!item.verdict && (
          <span title={item.posted_at ? new Date(item.posted_at).toLocaleDateString() : undefined}>
            {postedText(item.age_days)}
          </span>
        )}
        {!item.verdict?.reasons.some((reason) => reason.text === experienceText(item)) && (
          <span>{experienceText(item)}</span>
        )}
        {!item.verdict && item.reposted_from && (
          <span className="font-medium text-amber-900">
            Reposted, first listed {new Date(item.reposted_from).toLocaleDateString()}
          </span>
        )}
        {!item.verdict && item.remote_unconfirmed && (
          <span className="font-medium text-amber-900">Remote, check it accepts India</span>
        )}
      </div>
      {item.verdict && (
        <div className="feed-verdict" data-call={item.verdict.call}>
          <p>{calls[item.verdict.call]}</p>
          <ul>
            {item.verdict.reasons.map((reason) => (
              <li key={reason.text}>
                <span aria-hidden="true">{reason.good ? '+' : '−'}</span>
                <span className="sr-only">{reason.good ? 'For: ' : 'Against: '}</span>
                {reason.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      {(item.shown_skills.length > 0 || item.missing_skills.length > 0) && (
        <dl className="feed-skills">
          {proven.length > 0 && (
            <div>
              <dt>You can show</dt>
              <dd>
                {proven.map((entry, index) => (
                  <span key={entry.skill}>
                    {index > 0 && ', '}
                    {entry.skill} (
                    {entry.url.startsWith('https://') ? (
                      <a className="underline" href={entry.url} target="_blank" rel="noreferrer">
                        {entry.label}
                      </a>
                    ) : entry.kind === 'achievement' ? (
                      entry.label
                    ) : (
                      sources[entry.kind as keyof typeof sources]
                    )}
                    )
                  </span>
                ))}
              </dd>
            </div>
          )}
          {listed.length > 0 && (
            <div>
              <dt>On your skills list, no proof added yet</dt>
              <dd>{listed.map((entry) => entry.skill).join(', ')}</dd>
            </div>
          )}
          {item.missing_skills.length > 0 && (
            <div>
              <dt>Also mentioned</dt>
              <dd>{item.missing_skills.join(', ')}</dd>
            </div>
          )}
        </dl>
      )}
      <div className="job-row-actions">
        {item.saved_job_id ? (
          <a className="ui-button button-primary" href={`#/jobs/${item.saved_job_id}/prepare`}>
            Prepare application
          </a>
        ) : (
          <Button busy={busy} onClick={onSave} aria-label={`Save ${item.title} at ${item.company}`}>
            Save job
          </Button>
        )}
        <a className="ui-button button-secondary" href={item.url} target="_blank" rel="noreferrer">
          View on employer’s site
        </a>
        <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide description' : 'Read description'}
        </Button>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={onHide}
          aria-label={`Not for me: ${item.title} at ${item.company}`}
        >
          Not for me
        </Button>
      </div>
      {open && (
        <>
          {posting.isLoading && (
            <p role="status" className="mt-3 text-sm">
              Loading description…
            </p>
          )}
          <StatusMessage message={posting.error?.message || null} tone="error" />
          {posting.data && (
            <div className="feed-description" tabIndex={0} role="region" aria-label="Job description">
              {posting.data.open
                ? posting.data.description || 'The employer gave no description.'
                : 'The employer no longer lists this job.'}
            </div>
          )}
        </>
      )}
    </article>
  )
}
