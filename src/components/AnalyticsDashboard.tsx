import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { api, downloadBlob } from '../api/client'
import type { AnalyticsSummary } from '../types'
import { Button } from './Button'
import { Panel } from './Panel'
import { StatusMessage } from './StatusMessage'

/** Scores run 0 to 100, so the viewBox maps one unit to one point. */
function ScoreTrend({ points }: { points: AnalyticsSummary['score_trend'] }): React.JSX.Element {
  const step = points.length > 1 ? 300 / (points.length - 1) : 0
  const line = points.map((point, index) => `${index * step},${100 - point.score}`).join(' ')
  const first = points[0]
  const last = points[points.length - 1]
  return (
    <figure>
      <svg
        viewBox="-4 -4 308 108"
        className="w-full"
        role="img"
        aria-label={`Match score from ${first.score} on ${first.date} to ${last.score} on ${last.date}`}
      >
        {[0, 50, 100].map((y) => (
          <line key={y} x1="0" x2="300" y1={y} y2={y} className="stroke-ink-200" strokeWidth="0.5" />
        ))}
        <polyline points={line} fill="none" className="stroke-brand-600" strokeWidth="1.5" />
        {points.map((point, index) => (
          <circle key={point.analysis_id} cx={index * step} cy={100 - point.score} r="2" className="fill-brand-600">
            <title>{`${point.date}: ${point.score}`}</title>
          </circle>
        ))}
      </svg>
      <figcaption className="mt-2 flex justify-between text-xs text-ink-600">
        <span>
          {first.date}: {first.score}
        </span>
        {points.length > 1 && (
          <span>
            {last.date}: {last.score}
          </span>
        )}
      </figcaption>
    </figure>
  )
}

function exportCsv(summary: AnalyticsSummary): void {
  const rows = [
    ['metric', 'label', 'value'],
    ...Object.entries(summary.applications_by_stage).map(([stage, count]) => [
      'applications',
      stage,
      String(count),
    ]),
    ...summary.score_trend.map((item) => ['score', item.date, String(item.score)]),
    ...summary.recurring_gaps.map((item) => ['gap', item.keyword, String(item.count)]),
  ]
  const csv = rows
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))
    .join('\n')
  downloadBlob(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    'resume-automator-analytics.csv',
  )
}

export function AnalyticsDashboard(): React.JSX.Element {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const filters = { date_from: dateFrom, date_to: dateTo, company, role }
  const summary = useQuery({
    queryKey: ['analytics', filters],
    queryFn: () => api.analytics(filters),
  })
  const history = useQuery({ queryKey: ['analysis-history'], queryFn: api.analysisHistory })
  if (summary.isLoading)
    return (
      <Panel title="Career analytics">
        <p role="status">Loading analytics…</p>
      </Panel>
    )
  if (summary.error || !summary.data)
    return (
      <StatusMessage
        message={summary.error?.message || 'Analytics are unavailable.'}
        tone="error"
      />
    )
  const data = summary.data
  const stageData = Object.entries(data.applications_by_stage).map(([stage, count]) => ({
    stage,
    count,
  }))
  const mostInStage = Math.max(1, ...stageData.map((item) => item.count))
  return (
    <div className="space-y-5">
      <Panel
        title="Analytics filters"
        description="Metrics and sample sizes update to the selected reporting window."
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-sm font-medium text-ink-700">
            From
            <input
              className="mt-1 min-h-11 w-full rounded-lg border border-ink-300 px-3"
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
            />
          </label>
          <label className="text-sm font-medium text-ink-700">
            To
            <input
              className="mt-1 min-h-11 w-full rounded-lg border border-ink-300 px-3"
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
            />
          </label>
          <label className="text-sm font-medium text-ink-700">
            Company
            <input
              className="mt-1 min-h-11 w-full rounded-lg border border-ink-300 px-3"
              value={company}
              onChange={(event) => setCompany(event.target.value)}
            />
          </label>
          <label className="text-sm font-medium text-ink-700">
            Role
            <input
              className="mt-1 min-h-11 w-full rounded-lg border border-ink-300 px-3"
              value={role}
              onChange={(event) => setRole(event.target.value)}
            />
          </label>
        </div>
      </Panel>
      <div className="metric-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Panel title="Average match">
          <p className="font-mono text-4xl font-semibold text-brand-700">
            {data.average_match_score?.toFixed(1) ?? '—'}
          </p>
          <p className="mt-1 text-xs text-ink-500">Across {data.sample_size} recorded analyses</p>
        </Panel>
        <Panel title="Interview conversion">
          <p className="font-mono text-4xl font-semibold text-brand-700">
            {data.interview_conversion_rate !== null
              ? `${data.interview_conversion_rate.toFixed(1)}%`
              : '—'}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            Applied applications reaching interview or later
          </p>
        </Panel>
        <Panel title="Applications">
          <p className="font-mono text-4xl font-semibold text-brand-700">
            {Object.values(data.applications_by_stage).reduce((total, value) => total + value, 0)}
          </p>
          <p className="mt-1 text-xs text-ink-500">Across all pipeline stages</p>
        </Panel>
        <Panel title="Data controls">
          <Button variant="secondary" onClick={() => exportCsv(data)}>
            Export CSV
          </Button>
          <p className="mt-2 text-xs text-ink-500">Exports the underlying defined metrics.</p>
        </Panel>
      </div>
      {data.sample_size < 3 && (
        <StatusMessage message="History is limited. Scores across different target jobs are not directly comparable; no hiring outcome is inferred." />
      )}
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Application stages">
          {stageData.some((item) => item.count > 0) ? (
            <ul className="space-y-4 text-sm">
              {stageData.map(({ stage, count }) => (
                <li key={stage}>
                  <div className="insight-label">
                    <span className="capitalize">{stage}</span>
                    <span>{count}</span>
                  </div>
                  <div className="insight-bar" aria-hidden="true">
                    <span style={{ width: `${(100 * count) / mostInStage}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg bg-ink-50 p-6 text-ink-600">
              No application-stage data yet.
            </p>
          )}
        </Panel>
        <Panel title="Match-score history">
          {data.score_trend.length > 0 ? (
            <ScoreTrend points={data.score_trend} />
          ) : (
            <p className="rounded-lg bg-ink-50 p-6 text-ink-600">
              Run an analysis to create a score history.
            </p>
          )}
        </Panel>
        <Panel title="Recurring gaps" className="xl:col-span-2">
          <div className="flex flex-wrap gap-2">
            {data.recurring_gaps.map((gap) => (
              <span
                key={gap.keyword}
                className="rounded-full bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800"
              >
                {gap.keyword} · {gap.count}
              </span>
            ))}
          </div>
        </Panel>
      </div>
      <Panel
        title="Reproducible analysis history"
        description="Each scan has a stable fingerprint of the normalized resume and job description. Identical evidence produces the same fingerprint and deterministic score."
      >
        <StatusMessage message={history.error?.message || null} tone="error" />
        <div className="grid gap-3 lg:grid-cols-2">
          {(history.data || []).map((scan) => (
            <article key={scan.id} className="rounded-lg border border-ink-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-ink-950">Score {scan.score.toFixed(1)}</p>
                <time className="text-xs text-ink-500">
                  {new Date(scan.created_at).toLocaleString()}
                </time>
              </div>
              <p className="mt-2 font-mono text-xs text-ink-500" title={scan.input_fingerprint}>
                Evidence fingerprint {scan.input_fingerprint.slice(0, 12)}…
              </p>
              <p className="mt-2 text-sm font-medium text-brand-800">{scan.methodology.label}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-ink-600">
                {scan.methodology.limitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        {!history.isLoading && (history.data || []).length === 0 && (
          <p className="rounded-lg bg-ink-50 p-6 text-ink-600">No analyses recorded yet.</p>
        )}
      </Panel>
    </div>
  )
}
