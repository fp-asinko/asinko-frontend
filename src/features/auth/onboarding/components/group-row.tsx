import { useTranslations } from 'next-intl'
import { UserAvatar } from '@/components/molecules/user-avatar'
import type { GroupSuggestion } from '../onboarding.types'
import { MembershipRow } from './membership-row'

/**
 * A suggested group (specs/onboarding OB3-11), shaped as the search's rows (specs/search-groups):
 * avatar, handle, two lines of description, its members and its topics. The whole row joins it.
 */
export function GroupRow({ group }: { group: GroupSuggestion }) {
  const t = useTranslations('onboarding.groups')
  return (
    <MembershipRow
      slug={group.slug}
      handle={group.handle}
      kind="join"
      avatar={
        <UserAvatar
          name={group.handle}
          colorKey={group.colorKey}
          imageUrl={group.avatarUrl}
          size="md"
          className="shrink-0 rounded-lg"
        />
      }
    >
      <span className="truncate type-small font-bold">{group.handle}</span>{' '}
      {group.description && (
        <span className="line-clamp-2 type-small break-words text-muted-foreground">
          {group.description}
        </span>
      )}{' '}
      <span className="type-meta text-muted-foreground">
        {t('members', { count: group.memberCount })}
        {/* The backend's names, in the page's language (P-065). */}
        {group.topics.map((topic) => ` · ${topic.name}`).join('')}
      </span>
    </MembershipRow>
  )
}
