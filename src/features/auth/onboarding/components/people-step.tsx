import { useTranslations } from 'next-intl'
import { completeOnboarding } from '../actions/complete-onboarding.action'
import type { Loaded, PersonSuggestion } from '../onboarding.types'
import { PeopleList } from './people-list'
import { PRIMARY_PILL, QUIET_PILL } from './pills'

/**
 * Step 3 on the page (specs/onboarding OB-09, OB-10): the people, then Finish and Skip, which both
 * end the onboarding (`completeOnboarding`), in a form so they work without JavaScript.
 */
export function PeopleStep({ people, next }: { people: Loaded<PersonSuggestion[]>; next: string }) {
  const t = useTranslations('onboarding')

  return (
    <div className="flex flex-col gap-4">
      <PeopleList people={people} />
      <form action={completeOnboarding} className="flex items-center justify-between gap-3">
        <input type="hidden" name="next" value={next} />
        <button type="submit" className={`${QUIET_PILL} -ml-3`}>
          {t('skip')}
        </button>
        <button type="submit" className={PRIMARY_PILL}>
          {t('finish')}
        </button>
      </form>
    </div>
  )
}
