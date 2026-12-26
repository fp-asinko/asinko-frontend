'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useJoined } from '@/components/organisms/join'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { interestsOf, teasersOf } from '../lib/suggestions'
import type { GroupSuggestion, OnboardingStep, PersonSuggestion } from '../onboarding.types'
import { FeedTeaserCard } from './feed-teaser-card'
import { InterestPills } from './interest-pills'
import { OnboardingPanel } from './onboarding-panel'
import { MYSTERY_MARK } from './pills'

const SECTION = 'type-section text-muted-foreground'
const PANEL_TITLE = 'text-[1.375rem] leading-[1.2] font-bold tracking-[-0.01em]'
// Three empty cards, fading: written whole, so Tailwind finds them.
const GHOSTS = ['opacity-100', 'opacity-60', 'opacity-30'] as const
// The great investors, as the sepia "?" with a dashed edge, like "You?": never a face or a name (R3-Q2, PO 2026-12-25).
const INVESTORS = [0, 1, 2, 3, 4] as const

/** How far the questions went: what the panel shows beside them (R3-12). */
export type QuizProgress = { answered: number; total: number; revealed: boolean }

/**
 * The dark panel beside the onboarding's steps, from lg (specs/onboarding OB3-17, OB3-18, R3-6,
 * R3-12), as the simulation. In the questions, the great investors as sepia "?", a dashed "You?"
 * and how many you answered; after them, the sepia "?" of the hint. In groups and people, your
 * interests and a preview of your feed from what you joined or followed in this visit, newest
 * first, or three empty cards inviting you to.
 */
export function OnboardingAside({
  step,
  groups,
  people,
  quiz,
}: {
  step: OnboardingStep
  /** The groups suggested so far (none until their step loads). */
  groups: readonly GroupSuggestion[]
  people: readonly PersonSuggestion[]
  quiz: QuizProgress
}) {
  const t = useTranslations('onboarding.aside')
  const hint = useTranslations('onboarding.questions.hint')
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
    <OnboardingPanel label={t('label')}>
      {step === 'questions' && quiz.revealed ? (
        <div
          key="revealed"
          className="my-auto flex stagger flex-col items-center gap-3.5 pb-12 text-center"
        >
          <span
            aria-hidden
            className={`${MYSTERY_MARK} size-42 text-[4.5rem] motion-safe:animate-emblem-in`}
          >
            ?
          </span>
          <p className={PANEL_TITLE}>{t('revealTitle')}</p>
          <p className="type-ui text-muted-foreground">{hint('soon')}</p>
        </div>
      ) : step === 'questions' ? (
        <div key="questions" className="flex stagger flex-col gap-4.5">
          <p className={PANEL_TITLE}>{t('questionsTitle')}</p>
          <ul aria-hidden className="grid emblem-stagger grid-cols-3 gap-x-2 gap-y-4">
            {INVESTORS.map((index) => (
              <li key={index} className="flex justify-center">
                <span
                  className={cn(
                    MYSTERY_MARK,
                    'size-14 border-[1.5px] border-dashed border-hint-ink/60 text-[1.625rem]',
                  )}
                >
                  ?
                </span>
              </li>
            ))}
            <li className="flex flex-col items-center gap-1.5">
              <span className="flex size-14 items-center justify-center rounded-full border-[1.5px] border-dashed border-faint text-[1.375rem] font-bold">
                ?
              </span>
              <span className="type-meta font-semibold">{t('you')}</span>
            </li>
          </ul>
          {/* Its place kept until the questions load and say how many (none yet: 0). */}
          <p className={`type-small text-muted-foreground ${quiz.total ? '' : 'invisible'}`}>
            {t('answered', { count: quiz.answered, total: quiz.total })}
          </p>
        </div>
      ) : (
        // Again on each step: the panel follows it (R3-12).
        <div key={step} className="flex stagger flex-col gap-7">
          <section className="flex flex-col gap-3.5">
            <h3 className={SECTION}>{t('interests')}</h3>
            {interests.length > 0 ? (
              <InterestPills topics={interests} tone="dark" className="flex-wrap" />
            ) : (
              <p className="type-small text-muted-foreground">{t('interestsEmpty')}</p>
            )}
          </section>
          <section className="flex flex-col gap-2.5 border-t border-border-strong pt-4.5">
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
                      className={`flex flex-col gap-2 rounded-xl bg-muted p-3 ${fade}`}
                    >
                      <Skeleton className="h-2 w-2/5 rounded-full bg-border-strong" />
                      <Skeleton className="h-2.5 w-[90%] rounded-full bg-border-strong" />
                      <Skeleton className="h-2.5 w-[65%] rounded-full bg-border-strong" />
                    </div>
                  ))}
                </div>
                <p className="type-small text-muted-foreground">
                  {t(step === 'people' ? 'feedEmptyPeople' : 'feedEmptyGroups')}
                </p>
              </>
            )}
            {step === 'groups' && joinedGroups.length > 0 && (
              <p className="type-meta text-muted-foreground">{t('reach', { count: reach })}</p>
            )}
          </section>
        </div>
      )}
    </OnboardingPanel>
  )
}
