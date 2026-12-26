import { UserRoundIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { EmptyState } from '@/components/organisms/empty-state'
import { orderByIdentity } from '../lib/suggestions'
import type { Identity, Loaded, PersonSuggestion } from '../onboarding.types'
import { PersonRow } from './person-row'

/**
 * The suggested people (specs/onboarding OB3-14, OB3-15), on the page and in the modal: with your
 * identity, those who show the same way first. Without suggestions, or if they fail, an empty
 * state, and the step still ends.
 */
export function PeopleList({
  people,
  identity,
}: {
  people: Loaded<PersonSuggestion[]>
  /** Yours: puts first those with the same one (OB3-14). Without it, the backend's order. */
  identity?: Identity
}) {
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
  const ordered = identity ? orderByIdentity(list, identity) : list
  return (
    <ul className="-mx-2 stagger">
      {ordered.map((person) => (
        <PersonRow key={person.id} person={person} />
      ))}
    </ul>
  )
}
