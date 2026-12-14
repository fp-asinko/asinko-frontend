import { useTranslations } from 'next-intl'
import { UserAvatar } from '@/components/molecules/user-avatar'
import type { GroupSuggestion } from '../onboarding.types'
import { MembershipToggle } from './membership-toggle'

/**
 * A suggested group (specs/onboarding OB-06), shaped as the search's rows (specs/search-groups):
 * avatar, handle, two lines of description and its members, with Join apart. Not a link: opening
 * the group would leave the onboarding halfway.
 */
export function GroupRow({ group }: { group: GroupSuggestion }) {
  const t = useTranslations('onboarding.groups')
  return (
    <li className="flex items-start gap-3 border-b py-3 last:border-b-0">
      <UserAvatar
        name={group.handle}
        colorKey={group.colorKey}
        imageUrl={group.avatarUrl}
        size="md"
        className="shrink-0 rounded-md"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate type-small font-bold">{group.handle}</p>
        {group.description && (
          <p className="line-clamp-2 type-small break-words text-muted-foreground">
            {group.description}
          </p>
        )}
        <p className="type-meta text-muted-foreground">
          {t('members', { count: group.memberCount })}
        </p>
      </div>
      <MembershipToggle slug={group.slug} handle={group.handle} kind="join" />
    </li>
  )
}
