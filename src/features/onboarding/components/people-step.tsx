import { UserRoundIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { EmptyState } from '@/components/organisms/empty-state'
import { completeOnboarding } from '../actions/complete-onboarding.action'
import type { Loaded, PersonSuggestion } from '../onboarding.types'
import { PersonRow } from './person-row'
import { PRIMARY_PILL, QUIET_PILL } from './pills'

/**
 * Step 3 (specs/onboarding OB-09, OB-10): people with a track record to follow. Finish and Skip
 * both end the onboarding (`completeOnboarding`), in a form so they work without JavaScript.
 */
export function PeopleStep({ people, next }: { people: Loaded<PersonSuggestion[]>; next: string }) {
  const t = useTranslations('onboarding')
  const list = people.ok ? people.data : []

  return (
    <div className="flex flex-col gap-4">
      {list.length > 0 ? (
        <ul>
          {list.map((person) => (
            <PersonRow key={person.id} person={person} />
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<UserRoundIcon />}
          title={t(people.ok ? 'people.empty' : 'people.failed')}
          size="section"
        />
      )}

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
