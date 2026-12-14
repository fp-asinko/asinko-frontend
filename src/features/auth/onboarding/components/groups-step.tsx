import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { onboardingHref } from '../lib/onboarding-path'
import type { GroupSuggestion, Loaded } from '../onboarding.types'
import { GroupList } from './group-list'
import { PRIMARY_PILL, QUIET_PILL } from './pills'

/** Step 2 on the page (specs/onboarding OB-06 to OB-08): the groups, then on to step 3. */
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

  return (
    <div className="flex flex-col gap-4">
      <GroupList groups={groups} />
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
