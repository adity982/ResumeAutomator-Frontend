import { useState } from 'react'
import type { FeedPreferences } from '../types'
import { splitList } from '../utils/feed'
import { Button } from './Button'

export function FeedSettings({
  preferences,
  cities,
  busy,
  onSave,
}: {
  preferences: FeedPreferences
  cities: string[]
  busy: boolean
  onSave: (value: FeedPreferences) => void
}): React.JSX.Element {
  const [titles, setTitles] = useState(preferences.titles.join(', '))
  const [skills, setSkills] = useState(preferences.skills.join(', '))
  const [draft, setDraft] = useState(preferences)
  const field = 'mt-1 min-h-11 w-full rounded-lg border border-ink-300 px-3'
  return (
    <form
      className="grid gap-4 md:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault()
        onSave({ ...draft, titles: splitList(titles), skills: splitList(skills) })
      }}
    >
      <label className="text-sm font-medium text-ink-700">
        Your skills, comma separated
        <input
          className={field}
          value={skills}
          maxLength={1000}
          placeholder="Python, React, PostgreSQL"
          onChange={(event) => setSkills(event.target.value)}
        />
      </label>
      <label className="text-sm font-medium text-ink-700">
        Job titles, comma separated (blank for all software roles)
        <input
          className={field}
          value={titles}
          maxLength={500}
          placeholder="Backend, Data engineer"
          onChange={(event) => setTitles(event.target.value)}
        />
      </label>
      <label className="text-sm font-medium text-ink-700">
        Experience
        <select
          className={field}
          value={draft.experience}
          onChange={(event) =>
            setDraft({ ...draft, experience: event.target.value as FeedPreferences['experience'] })
          }
        >
          <option value="entry">Fresher, up to 2 years</option>
          <option value="mid">Up to 4 years</option>
          <option value="any">Any level</option>
        </select>
      </label>
      <label className="text-sm font-medium text-ink-700">
        Posted within
        <select
          className={field}
          value={draft.max_age_days}
          onChange={(event) =>
            setDraft({
              ...draft,
              max_age_days: Number(event.target.value) as FeedPreferences['max_age_days'],
            })
          }
        >
          <option value={7}>7 days</option>
          <option value={30}>30 days</option>
          <option value={90}>90 days</option>
          <option value={0}>Any time</option>
        </select>
      </label>
      <fieldset className="md:col-span-2">
        <legend className="text-sm font-medium text-ink-700">Cities (none means all of India)</legend>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-700">
          {cities.map((city) => (
            <label key={city} className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                checked={draft.locations.includes(city)}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    locations: event.target.checked
                      ? [...draft.locations, city]
                      : draft.locations.filter((item) => item !== city),
                  })
                }
              />
              {city}
            </label>
          ))}
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={draft.include_remote}
              onChange={(event) => setDraft({ ...draft, include_remote: event.target.checked })}
            />
            Include remote
          </label>
        </div>
      </fieldset>
      <div className="md:col-span-2">
        <Button type="submit" busy={busy}>
          Save feed settings
        </Button>
      </div>
    </form>
  )
}
