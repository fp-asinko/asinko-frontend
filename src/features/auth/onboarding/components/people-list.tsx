import { UserRoundIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { EmptyState } from '@/components/organisms/empty-state'
import type { Loaded, PersonSuggestion } from '../onboarding.types'
import { PersonRow } from './person-row'

/**
 * Step 3's people (specs/onboarding OB-09), on the page and in the modal. Without suggestions, or
 * if they fail, an empty state, and the step still ends.
 */
export function PeopleList({ people }: { people: Loaded<PersonSuggestion[]> }) {
  const t = useTranslations('onboarding.people')
  const list = people.ok ? people.data : []

  if (list.length === 0) {
    return (
      <EmptyState
        icon={<UserRoundIcon />}
        title={t(people.ok ? 'empty' : 'failed')}
        size="section"
      />
    )
  }
  return (
    <ul>
      {list.map((person) => (
        <PersonRow key={person.id} person={person} />
      ))}
    </ul>
  )
}
