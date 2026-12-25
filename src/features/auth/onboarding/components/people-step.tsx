import { useTranslations } from 'next-intl'
import type { Identity, Loaded, OnboardingStep, PersonSuggestion } from '../onboarding.types'
import { StepEnd } from './groups-step'
import { PeopleList } from './people-list'

/**
 * The people on the page (specs/onboarding OB3-14 to OB3-16), those who show as you do first:
 * then the groups (with your name), or the end, which `completeOnboarding` marks, in a form so it
 * works without JavaScript.
 */
export function PeopleStep({
  people,
  identity,
  onward,
  next,
}: {
  people: Loaded<PersonSuggestion[]>
  identity: Identity
  onward: OnboardingStep | null
  next: string
}) {
  const t = useTranslations('onboarding')
  return (
    <div className="flex flex-col gap-4">
      <PeopleList people={people} identity={identity} />
      <StepEnd onward={onward} next={next} label={t(onward ? 'continue' : 'finish')} />
    </div>
  )
}
