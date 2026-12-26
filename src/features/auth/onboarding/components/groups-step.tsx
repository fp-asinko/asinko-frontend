import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { completeOnboarding } from '../actions/complete-onboarding.action'
import { onboardingHref } from '../lib/onboarding-path'
import type { GroupSuggestion, Loaded, OnboardingStep } from '../onboarding.types'
import { GroupList } from './group-list'
import { PRIMARY_PILL, QUIET_PILL } from './pills'

/**
 * The groups on the page (specs/onboarding OB3-10 to OB3-13): then the next step, or the end when
 * it is the last (with your name). Links and a form, so it works without JavaScript.
 */
export function GroupsStep({
  groups,
  onward,
  next,
}: {
  groups: Loaded<GroupSuggestion[]>
  /** The step after, or null when this is the last. */
  onward: OnboardingStep | null
  next: string
}) {
  const t = useTranslations('onboarding')
  return (
    <div className="flex flex-col gap-4">
      <GroupList groups={groups} headingLevel={2} />
      <StepEnd onward={onward} next={next} label={t(onward ? 'continue' : 'finish')} />
    </div>
  )
}

/** Skip for now and Continue (or Finish), as links to the next step or a form that ends it. */
export function StepEnd({
  onward,
  next,
  label,
}: {
  onward: OnboardingStep | null
  next: string
  label: string
}) {
  const t = useTranslations('onboarding')
  if (onward) {
    const href = onboardingHref(onward, { next })
    return (
      <div className="flex items-center justify-between gap-3">
        <Link href={href} className={`${QUIET_PILL} -ml-3`}>
          {t('skipForNow')}
        </Link>
        <Link href={href} className={PRIMARY_PILL}>
          {label}
        </Link>
      </div>
    )
  }
  return (
    <form action={completeOnboarding} className="flex items-center justify-between gap-3">
      <input type="hidden" name="next" value={next} />
      <button type="submit" className={`${QUIET_PILL} -ml-3`}>
        {t('skipForNow')}
      </button>
      <button type="submit" className={PRIMARY_PILL}>
        {label}
      </button>
    </form>
  )
}
