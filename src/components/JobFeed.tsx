import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { FeedCall, FeedItem } from '../types'
import { checkedText } from '../utils/feed'
import { Button } from './Button'
import { FeedRow } from './FeedRow'
import { FeedSettings } from './FeedSettings'
import { Panel } from './Panel'
import { StatusMessage } from './StatusMessage'

const PAGE = 20
const filters: Array<[FeedCall | '', string]> = [
  ['', 'All'],
  ['apply', 'Worth applying'],
  ['stretch', 'A stretch'],
  ['skip', 'Probably skip'],
]

export function JobFeed(): React.JSX.Element {
  const client = useQueryClient()
  const [sort, setSort] = useState<'best' | 'newest'>('best')
  const [call, setCall] = useState<FeedCall | ''>('')
  const [offset, setOffset] = useState(0)
  const [lastHidden, setLastHidden] = useState<FeedItem | null>(null)
  const [settingsOpen, setSettingsOpen] = useState<boolean | null>(null)
  const feed = useQuery({
    queryKey: ['feed', sort, offset, call],
    queryFn: () => api.feed(sort, offset, call),
    placeholderData: keepPreviousData,
    // Poll quickly only while there is nothing to read, so rows rarely move under the reader.
    refetchInterval: (query) =>
      query.state.data?.sync.refreshing ? (query.state.data.total ? 20_000 : 4_000) : false,
  })
  const reload = (): Promise<void> => client.invalidateQueries({ queryKey: ['feed'] })

  const refresh = useMutation({ mutationFn: api.refreshFeed })
  const { mutate: startRefresh } = refresh
  useEffect(() => {
    let timer: number | undefined
    startRefresh(undefined, {
      onSuccess: ({ started }) => {
        if (started)
          timer = window.setTimeout(
            () => void client.invalidateQueries({ queryKey: ['feed'] }),
            1_500,
          )
      },
    })
    return () => window.clearTimeout(timer)
  }, [client, startRefresh])

  const save = useMutation({
    mutationFn: (item: FeedItem) => api.saveFeedJob(item.id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['jobs'] })
      return reload()
    },
  })
  const hide = useMutation({
    mutationFn: (item: FeedItem) => api.hideFeedJob(item.id),
    onSuccess: (_, item) => {
      setLastHidden(item)
      return reload()
    },
  })
  const undo = useMutation({
    mutationFn: (item: FeedItem) => api.unhideFeedJob(item.id),
    onSuccess: () => {
      setLastHidden(null)
      return reload()
    },
  })
  const unhideAll = useMutation({
    mutationFn: api.unhideAllFeedJobs,
    onSuccess: () => {
      setLastHidden(null)
      return reload()
    },
  })
  const preferences = useMutation({
    mutationFn: api.saveFeedPreferences,
    onSuccess: () => {
      setOffset(0)
      setSettingsOpen(false)
      return reload()
    },
  })
  const caughtUp = useMutation({ mutationFn: api.feedCaughtUp, onSuccess: reload })

  const error =
    feed.error ||
    refresh.error ||
    save.error ||
    hide.error ||
    undo.error ||
    unhideAll.error ||
    preferences.error ||
    caughtUp.error
  const data = feed.data

  // Saving or hiding can empty the last page; step back rather than show nothing.
  if (data && !feed.isPlaceholderData && offset > 0 && offset >= data.total)
    setOffset(Math.max(0, Math.floor((data.total - 1) / PAGE) * PAGE))

  if (!data)
    return (
      <Panel title={feed.isLoading ? 'Opening your feed…' : 'Your feed didn’t load'}>
        {feed.isLoading ? (
          <p role="status" className="text-sm text-ink-600">
            The first visit in a while can take up to a minute while the server wakes up.
          </p>
        ) : (
          <>
            <StatusMessage message={error?.message || null} tone="error" />
            <Button className="mt-4" onClick={() => void feed.refetch()}>
              Try again
            </Button>
          </>
        )}
      </Panel>
    )

  const { sync, calls } = data
  const judged = calls ? calls.apply + calls.stretch + calls.skip : 0
  const saveSettings = preferences.mutate
  return (
    <div className="space-y-5">
      <details
        className="disclosure"
        open={settingsOpen ?? !data.configured}
        onToggle={(event) => setSettingsOpen(event.currentTarget.open)}
      >
        <summary className="cursor-pointer font-medium text-ink-900">
          {data.configured ? 'Feed settings' : 'Tell us what you’re looking for'}
        </summary>
        <div className="mt-5">
          <p className="mb-5 text-sm leading-6 text-ink-700">
            Not sure what to enter?{' '}
            <a className="underline" href="#/roles">
              Find roles from your resume
            </a>{' '}
            and we’ll fill this in.
          </p>
          <FeedSettings
            key={JSON.stringify(data.preferences)}
            preferences={data.preferences}
            cities={data.cities}
            busy={preferences.isPending}
            onSave={(value) => saveSettings(value)}
          />
        </div>
      </details>
      <StatusMessage message={error?.message || null} tone="error" />
      <Panel>
        <div className="feed-toolbar">
          <div>
            <h2 className="panel-title">
              {data.total} {data.total === 1 ? 'role' : 'roles'}
              {data.new_count > 0 && `, ${data.new_count} new`}
            </h2>
            <p className="mt-2 text-sm text-ink-600" role="status">
              {sync.boards_checked} of {sync.boards_total} employer boards,{' '}
              {checkedText(sync.last_checked_at)}
              {sync.refreshing && '. Checking for more now…'}
              {!sync.refreshing &&
                sync.boards_failing > 0 &&
                `. ${sync.boards_failing} couldn’t be reached and will be retried.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm text-ink-700">
              Sort by{' '}
              <select
                className="min-h-11 rounded-lg border border-ink-300 px-3"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as 'best' | 'newest')
                  setOffset(0)
                }}
              >
                <option value="best">Skills and freshness</option>
                <option value="newest">Newest first</option>
              </select>
            </label>
            {data.new_count > 0 && (
              <Button
                variant="secondary"
                busy={caughtUp.isPending}
                onClick={() => caughtUp.mutate(data.generated_at)}
              >
                I’m caught up
              </Button>
            )}
          </div>
        </div>
        {calls && (judged > 0 || call) && (
          <div className="feed-filters" role="group" aria-label="Show">
            {filters.map(([value, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={call === value}
                onClick={() => {
                  setCall(value)
                  setOffset(0)
                }}
              >
                {label}
                {value && ` ${calls[value]}`}
              </button>
            ))}
          </div>
        )}
        {calls && judged === 0 && !call && data.total > 0 && (
          <p className="mt-4 text-sm leading-6 text-ink-600">
            Add your skills in feed settings, or proof in{' '}
            <a className="underline" href="#/evidence">
              My evidence
            </a>
            , to see which roles are worth applying to.
          </p>
        )}
        {lastHidden && (
          <p role="status" className="mt-4 text-sm text-ink-700">
            Hid {lastHidden.title} at {lastHidden.company}.{' '}
            <button
              className="underline"
              disabled={undo.isPending}
              onClick={() => undo.mutate(lastHidden)}
            >
              Undo
            </button>
          </p>
        )}
        {data.items.length === 0 && (
          <p className="mt-5 rounded-lg bg-ink-50 p-6 text-sm leading-6 text-ink-600">
            {call
              ? 'No roles in this group right now.'
              : sync.refreshing
                ? 'Reading employer job boards. Roles appear here as each board finishes, usually within two minutes.'
                : 'No roles match right now. Widen the posting date, experience or cities in your feed settings.'}
          </p>
        )}
        <div className="job-list">
          {data.items.map((item) => (
            <FeedRow
              key={item.id}
              item={item}
              busy={
                (save.isPending && save.variables?.id === item.id) ||
                (hide.isPending && hide.variables?.id === item.id)
              }
              onSave={() => save.mutate(item)}
              onHide={() => hide.mutate(item)}
            />
          ))}
        </div>
        {data.total > PAGE && (
          <div className="mt-4 flex items-center gap-3 text-sm text-ink-600">
            <Button
              variant="secondary"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE))}
            >
              Previous
            </Button>
            <span>
              {offset + 1}–{Math.min(offset + PAGE, data.total)} of {data.total}
            </span>
            <Button
              variant="secondary"
              disabled={offset + PAGE >= data.total}
              onClick={() => setOffset(offset + PAGE)}
            >
              Next
            </Button>
          </div>
        )}
        {(data.too_old_count > 0 || data.hidden_count > 0) && (
          <div className="mt-6 space-y-2 border-t border-ink-200 pt-4 text-sm text-ink-600">
            {data.too_old_count > 0 && (
              <p>
                Left out {data.too_old_count} matching {data.too_old_count === 1 ? 'role' : 'roles'}{' '}
                posted more than {data.preferences.max_age_days} days ago.{' '}
                <button
                  className="underline"
                  disabled={preferences.isPending}
                  onClick={() => saveSettings({ ...data.preferences, max_age_days: 0 })}
                >
                  Show them too
                </button>
              </p>
            )}
            {data.hidden_count > 0 && (
              <p>
                You marked {data.hidden_count} as not for you.{' '}
                <button
                  className="underline"
                  disabled={unhideAll.isPending}
                  onClick={() => unhideAll.mutate()}
                >
                  Bring them back
                </button>
              </p>
            )}
          </div>
        )}
      </Panel>
    </div>
  )
}
