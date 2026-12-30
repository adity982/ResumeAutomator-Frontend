import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import type { InsightRow } from '../types'
import { Panel } from './Panel'
import { StatusMessage } from './StatusMessage'

const headings = {
  source: 'Where you found the job',
  resume: 'Which resume you sent',
  age: 'How soon you applied',
} as const

function Row({ row }: { row: InsightRow }): React.JSX.Element {
  return (
    <li>
      <div className="insight-label">
        <span>{row.label}</span>
        <span>
          {row.decided > 0 && `${row.interviews} of ${row.decided} reached interview`}
          {row.rate !== null && ` (${row.rate}%)`}
          {row.decided > 0 && row.waiting > 0 && ', '}
          {row.waiting > 0 && `${row.waiting} waiting`}
        </span>
      </div>
      {row.rate !== null && (
        <div className="insight-bar" aria-hidden="true">
          <span style={{ width: `${row.rate}%` }} />
        </div>
      )}
    </li>
  )
}

export function Insights(): React.JSX.Element {
  const insights = useQuery({ queryKey: ['insights'], queryFn: api.insights })
  const data = insights.data
  return (
    <Panel
      title="What’s working"
      description="How often your applications reached an interview, from the stages you record here."
    >
      {insights.isLoading && <p role="status">Loading your results…</p>}
      <StatusMessage message={insights.error?.message || null} tone="error" />
      {data && data.applied === 0 && (
        <p className="rounded-lg bg-ink-50 p-6 text-sm leading-6 text-ink-600">
          Move an application to Applied and it will be counted here. Update its stage when you hear
          back.
        </p>
      )}
      {data && data.applied > 0 && (
        <>
          <p className="text-sm leading-6 text-ink-700">
            {data.applied} applied, {data.interviews} reached interview, {data.waiting} still waiting.
          </p>
          <div className="insight-groups">
            {data.groups
              .filter((group) => group.rows.length > 0)
              .map((group) => (
                <section key={group.key} aria-label={headings[group.key]}>
                  <h3 className="font-medium text-ink-950">{headings[group.key]}</h3>
                  <ul>
                    {group.rows.map((row) => (
                      <Row key={row.label} row={row} />
                    ))}
                  </ul>
                </section>
              ))}
          </div>
          <p className="mt-5 text-sm leading-6 text-ink-600">
            Percentages appear once a group has {data.min_group} results. Applications under{' '}
            {data.wait_days} days old with no reply count as waiting. Small differences can be chance.
          </p>
        </>
      )}
    </Panel>
  )
}
