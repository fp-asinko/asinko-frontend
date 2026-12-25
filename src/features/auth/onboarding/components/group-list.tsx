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
export function GroupList({ groups }: { groups: Loaded<GroupSuggestion[]> }) {
  const t = useTranslations('onboarding.groups')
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
      <JoinedCount slugs={list.map((group) => group.slug)} />
      {forYou.length > 0 && (
        <section aria-labelledby={`${ids}-for-you`} className="flex flex-col gap-1">
          <div className="flex flex-col">
            <h3 id={`${ids}-for-you`} className="type-small font-semibold">
              {t('forYou')}
            </h3>
            <p className="type-meta text-muted-foreground">{t('forYouHint')}</p>
          </div>
          <ul className="-mx-3">
            {forYou.map((group) => (
              <GroupRow key={group.slug} group={group} />
            ))}
          </ul>
        </section>
      )}
      {more.length > 0 &&
        (forYou.length > 0 ? (
          <section aria-labelledby={`${ids}-more`} className="flex flex-col gap-1">
            <h3 id={`${ids}-more`} className="type-small font-semibold text-muted-foreground">
              {t('more')}
            </h3>
            <ul className="-mx-3">
              {more.map((group) => (
                <GroupRow key={group.slug} group={group} />
              ))}
            </ul>
          </section>
        ) : (
          <ul className="-mx-3">
            {more.map((group) => (
              <GroupRow key={group.slug} group={group} />
            ))}
          </ul>
        ))}
    </div>
  )
}
