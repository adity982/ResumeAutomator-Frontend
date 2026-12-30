import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { AnalyticsDashboard } from './AnalyticsDashboard'

const mock = vi.hoisted(() => ({ analytics: vi.fn(), analysisHistory: vi.fn() }))
vi.mock('../api/client', () => ({ api: mock, downloadBlob: vi.fn() }))

it.each([
  [[{ date: '2026-12-01', score: 40, analysis_id: 1 }], '0,60'],
  [
    [
      { date: '2026-12-01', score: 40, analysis_id: 1 },
      { date: '2026-12-02', score: 75, analysis_id: 2 },
    ],
    '0,60 300,25',
  ],
])('draws the score history to scale', async (score_trend, points) => {
  mock.analysisHistory.mockResolvedValue([])
  mock.analytics.mockResolvedValue({
    applications_by_stage: { saved: 1, applied: 2, interview: 0, offer: 0, closed: 0 },
    average_match_score: 50,
    score_trend,
    recurring_gaps: [],
    interview_conversion_rate: null,
    sample_size: score_trend.length,
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AnalyticsDashboard />
    </QueryClientProvider>,
  )
  const chart = await screen.findByRole('img', { name: /^Match score from 40/ })
  expect(chart.querySelector('polyline')).toHaveAttribute('points', points)
  expect(chart.querySelectorAll('circle')).toHaveLength(score_trend.length)
})
