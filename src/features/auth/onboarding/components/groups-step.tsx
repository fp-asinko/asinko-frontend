import { UsersIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { EmptyState } from '@/components/organisms/empty-state'
import { Link } from '@/i18n/navigation'
import { onboardingHref } from '../lib/onboarding-path'
import type { GroupSuggestion, Loaded } from '../onboarding.types'
import { GroupRow } from './group-row'
import { JoinedCount } from './joined-count'
import { PRIMARY_PILL, QUIET_PILL } from './pills'

/**
 * Step 2 (specs/onboarding OB-06 to OB-08): the groups for the picked topics, none joined in
 * advance, with the count of the joined ones. Without suggestions, or if they fail, an empty state:
 * a secondary section, so the step still goes on.
 */
export function GroupsStep({
  groups,
  topics,
  next,
}: {
  groups: Loaded<GroupSuggestion[]>
  topics: readonly string[]
  next: string
}) {
  const t = useTranslations('onboarding')
  const onward = onboardingHref('people', { topics, next })
  const list = groups.ok ? groups.data : []

  return (
    <div className="flex flex-col gap-4">
      {list.length > 0 ? (
        <>
          <JoinedCount slugs={list.map((group) => group.slug)} />
          <ul>
            {list.map((group) => (
              <GroupRow key={group.slug} group={group} />
            ))}
          </ul>
        </>
      ) : (
        <EmptyState
          icon={<UsersIcon />}
          title={t(groups.ok ? 'groups.empty' : 'groups.failed')}
          size="section"
        />
      )}

      <div className="flex items-center justify-between gap-3">
        <Link href={onward} className={`${QUIET_PILL} -ml-3`}>
          {t('skip')}
        </Link>
        <Link href={onward} className={PRIMARY_PILL}>
          {t('continue')}
        </Link>
      </div>
    </div>
  )
}
