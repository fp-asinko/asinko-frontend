import { UsersIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { EmptyState } from '@/components/organisms/empty-state'
import type { GroupSuggestion, Loaded } from '../onboarding.types'
import { GroupRow } from './group-row'
import { JoinedCount } from './joined-count'

/**
 * Step 2's groups (specs/onboarding OB-06 to OB-08), on the page and in the modal: none joined in
 * advance, with the count of the joined ones. Without suggestions, or if they fail, an empty
 * state: a secondary section, so the step still goes on.
 */
export function GroupList({ groups }: { groups: Loaded<GroupSuggestion[]> }) {
  const t = useTranslations('onboarding.groups')
  const list = groups.ok ? groups.data : []

  if (list.length === 0) {
    return (
      <EmptyState icon={<UsersIcon />} title={t(groups.ok ? 'empty' : 'failed')} size="section" />
    )
  }
  return (
    <>
      <JoinedCount slugs={list.map((group) => group.slug)} />
      <ul>
        {list.map((group) => (
          <GroupRow key={group.slug} group={group} />
        ))}
      </ul>
    </>
  )
}
