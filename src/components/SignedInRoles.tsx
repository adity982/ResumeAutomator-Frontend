import { useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { RoleMatch, type RoleSearch } from './RoleMatch'

export function SignedInRoles({
  search,
  onSearch,
}: {
  search: RoleSearch | null
  onSearch: (search: RoleSearch) => void
}): React.JSX.Element {
  const client = useQueryClient()
  return (
    <RoleMatch
      search={search}
      onSearch={onSearch}
      onUse={async (role, { experience, result }) => {
        const { preferences } = await api.feed('best', 0)
        await api.saveFeedPreferences({
          ...preferences,
          titles: role.feed_titles,
          skills: [...new Set([...result.skills, ...preferences.skills])].slice(0, 40),
          experience,
        })
        await client.invalidateQueries({ queryKey: ['feed'] })
        window.location.hash = '/today'
      }}
    />
  )
}
