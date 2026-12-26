import { UsersIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { EmptyState } from '@/components/organisms/empty-state'
import type { GroupSuggestion, Loaded } from '../onboarding.types'
import { GroupRow } from './group-row'
import { JoinedCount } from './joined-count'

/**
 * The suggested groups (specs/onboarding OB3-10, OB3-11), on the page and in the modal: "For you"
 * (chosen by the saved answers) and "More groups", none joined in advance, with the count of the
 * joined ones. Without any "For you", only the rest, without a title. Without suggestions, or if
 * they fail, an empty state: a secondary section, so the step still goes on.
 */
export function GroupList({
  groups,
  headingLevel = 3,
  count = true,
}: {
  groups: Loaded<GroupSuggestion[]>
  /** "You joined N groups" on top; the modal says it beside its button instead (R3-12). */
  count?: boolean
  /** Under the step's title: an h2 in the modal (its title), an h1 on the page. */
  headingLevel?: 2 | 3
}) {
  const t = useTranslations('onboarding.groups')
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const ids = useId()
  const list = groups.ok ? groups.data : []

  if (list.length === 0) {
    return (
      <EmptyState icon={<UsersIcon />} title={t(groups.ok ? 'empty' : 'failed')} size="section" />
    )
  }
  const forYou = list.filter((group) => group.match)
  const more = list.filter((group) => !group.match)
  return (
    <div className="flex flex-col gap-4">
      {count && <JoinedCount slugs={list.map((group) => group.slug)} />}
      {forYou.length > 0 && (
        <section aria-labelledby={`${ids}-for-you`} className="flex flex-col gap-1">
          <div className="flex flex-col">
            <Heading id={`${ids}-for-you`} className="type-small font-semibold">
              {t('forYou')}
            </Heading>
            <p className="type-meta text-muted-foreground">{t('forYouHint')}</p>
          </div>
          <ul className="-mx-2 stagger">
            {forYou.map((group) => (
              <GroupRow key={group.slug} group={group} />
            ))}
          </ul>
        </section>
      )}
      {more.length > 0 &&
        (forYou.length > 0 ? (
          <section aria-labelledby={`${ids}-more`} className="flex flex-col gap-1">
            <Heading id={`${ids}-more`} className="type-small font-semibold text-muted-foreground">
              {t('more')}
            </Heading>
            <ul className="-mx-2 stagger">
              {more.map((group) => (
                <GroupRow key={group.slug} group={group} />
              ))}
            </ul>
          </section>
        ) : (
          <ul className="-mx-2 stagger">
            {more.map((group) => (
              <GroupRow key={group.slug} group={group} />
            ))}
          </ul>
        ))}
    </div>
  )
}
