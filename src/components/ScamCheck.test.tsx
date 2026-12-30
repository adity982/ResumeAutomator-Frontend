import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Insights } from './Insights'
import { ScamCheck } from './ScamCheck'

const mock = vi.hoisted(() => ({ insights: vi.fn() }))
vi.mock('../api/client', () => ({ api: mock }))

it('checks a message, quotes the evidence and clears a stale result on edit', async () => {
  const user = userEvent.setup()
  render(<ScamCheck />)
  const button = screen.getByRole('button', { name: 'Check this message' })
  expect(button).toBeDisabled()
  await user.click(screen.getByRole('textbox'))
  await user.paste('Pay a registration fee of Rs 999 to confirm.')
  await user.click(button)
  expect(screen.getByRole('heading', { name: /strong warning signs/ })).toBeInTheDocument()
  expect(screen.getByText('“Pay a registration fee of Rs 999 to confirm”')).toBeInTheDocument()
  await user.type(screen.getByRole('textbox'), ' ok')
  expect(screen.queryByRole('heading', { name: /strong warning signs/ })).not.toBeInTheDocument()
})

it('shows percentages only for groups the API considers large enough', async () => {
  mock.insights.mockResolvedValue({
    applied: 7, interviews: 2, waiting: 1, wait_days: 14, min_group: 5,
    groups: [
      { key: 'source', rows: [
        { label: 'LinkedIn', decided: 5, interviews: 1, waiting: 1, rate: 20 },
        { label: 'Naukri', decided: 1, interviews: 1, waiting: 0, rate: null },
      ] },
      { key: 'age', rows: [] },
    ],
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Insights />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('1 of 5 reached interview (20%), 1 waiting')).toBeInTheDocument()
  expect(screen.getByText('1 of 1 reached interview')).toBeInTheDocument()
  expect(screen.queryByText('How soon you applied')).not.toBeInTheDocument()
})
