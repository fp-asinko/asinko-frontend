'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useJoined } from '@/components/organisms/join'
import { Skeleton } from '@/components/ui/skeleton'
import { interestsOf, teasersOf } from '../lib/suggestions'
import type { GroupSuggestion, OnboardingFlowStep, PersonSuggestion } from '../onboarding.types'
import { FeedTeaserCard } from './feed-teaser-card'
import { InterestPills } from './interest-pills'

const SECTION = 'type-section text-background/75'

// Three empty cards, fading: written whole, so Tailwind finds them.
const GHOSTS = ['opacity-100', 'opacity-60', 'opacity-30'] as const

/**
 * The dark panel beside the onboarding's steps, from lg (specs/onboarding OB3-17, OB3-18, R3-6):
 * the colors inverted, as the simulation. In the questions, what they lead to; in groups and
 * people, your interests and a preview of your feed from what you joined or followed in this
 * visit, newest first, or three empty cards inviting you to.
 */
export function OnboardingAside({
  step,
  groups,
  people,
}: {
  step: OnboardingFlowStep
  /** The groups suggested so far (none until their step loads). */
  groups: readonly GroupSuggestion[]
  people: readonly PersonSuggestion[]
}) {
  const t = useTranslations('onboarding.aside')
  const { joinedSlugs } = useJoined()
  // Fixed for the visit: a thesis's "ends in…" does not tick.
  const [now] = useState(() => new Date())

  const joinedGroups = joinedSlugs.flatMap((slug) => groups.filter((group) => group.slug === slug))
  const followed = joinedSlugs.flatMap((slug) =>
    people.filter((person) => person.channelSlug === slug),
  )
  const interests = interestsOf(joinedSlugs, groups)
  const teasers = teasersOf(
    step === 'people'
      ? followed.map((person) => person.latestPost)
      : joinedGroups.map((group) => group.topPost),
  )
  const reach = joinedGroups.reduce((sum, group) => sum + group.memberCount, 0)

  return (
    <aside
      aria-label={t('label')}
      className="hidden w-[340px] shrink-0 flex-col gap-7 bg-foreground px-7 py-8 text-background lg:flex"
    >
      {step === 'questions' ? (
        <div className="flex flex-col gap-2">
          <p className="text-[1.375rem] leading-[1.2] font-bold">{t('questionsTitle')}</p>
          <p className="type-small text-background/75">{t('questionsIntro')}</p>
        </div>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <h3 className={SECTION}>{t('interests')}</h3>
            {interests.length > 0 ? (
              <InterestPills topics={interests} tone="dark" className="flex-wrap" />
            ) : (
              <p className="type-small text-background/75">{t('interestsEmpty')}</p>
            )}
          </section>
          <section className="flex flex-col gap-3 border-t border-background/20 pt-5">
            <h3 className={SECTION}>{t('feed')}</h3>
            {teasers.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {teasers.map((teaser) => (
                  <FeedTeaserCard key={teaser.id} teaser={teaser} now={now} />
                ))}
              </ul>
            ) : (
              <>
                <div aria-hidden className="flex flex-col gap-2">
                  {GHOSTS.map((fade) => (
                    <div
                      key={fade}
                      className={`flex flex-col gap-2 rounded-xl bg-background/10 p-3 ${fade}`}
                    >
                      <Skeleton className="h-2 w-2/5 rounded-full bg-background/15" />
                      <Skeleton className="h-2.5 w-[90%] rounded-full bg-background/15" />
                      <Skeleton className="h-2.5 w-[65%] rounded-full bg-background/15" />
                    </div>
                  ))}
                </div>
                <p className="type-small text-background/75">
                  {t(step === 'people' ? 'feedEmptyPeople' : 'feedEmptyGroups')}
                </p>
              </>
            )}
            {step === 'groups' && joinedGroups.length > 0 && (
              <p className="type-meta text-background/75">{t('reach', { count: reach })}</p>
            )}
          </section>
        </>
      )}
    </aside>
  )
}
