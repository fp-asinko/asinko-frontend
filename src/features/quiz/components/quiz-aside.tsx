'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { useSyncExternalStore, type ReactNode } from 'react'
import { readQuizLive, subscribeQuizLive, type QuizLive } from '../lib/quiz-live'
import { InvestorPortrait } from './investor-portrait'
import { QuizSectionsCard } from './quiz-sections-card'

/**
 * The dark panel in the right column, from lg (specs/investor-quiz § 5, Juan 2026-12-27), as the
 * onboarding's beside its steps: the preview has a place of its own and the question stays alone
 * in the middle. Before the preview, the sepia "?" and when it comes; then how alike, as the card
 * above the question on smaller screens. The server's progress on arrival; then what the runner
 * publishes. Under it, each section's progress (QZ-23). Not on the cover, which has its own "?" (Juan, 2026-12-27): the panel arrives with the
 * first question, and the cover shows `cover` instead; with the result, `result`.
 */
export function QuizAside({
  initial,
  cover,
  result,
}: {
  initial: QuizLive
  /** What the column shows on the cover instead (QZ-22): the banner and the two cards. */
  cover?: ReactNode
  /** And with the result: the banner. */
  result?: ReactNode
}) {
  const t = useTranslations('quiz.aside')
  const preview = useTranslations('quiz.preview')
  const format = useFormatter()
  const live = useSyncExternalStore(subscribeQuizLive, readQuizLive, () => null) ?? initial
  if (live.screen === 'cover') return cover ?? null
  if (live.screen === 'result') return result ?? null
  return (
    <>
      <section
        aria-label={t('label')}
        className="m-3.5 flex flex-col items-center gap-3.5 rounded-2xl bg-foreground px-5 py-7 text-center text-background motion-safe:animate-pop-in"
      >
        <InvestorPortrait photoUrl={live.preview?.photoUrl ?? null} size={168} />
        {live.preview ? (
          <>
            <p aria-live="polite" className="type-post-title">
              <span key={live.preview.pct} className="inline-block motion-safe:animate-count-up">
                {preview('title', {
                  pct: format.number(live.preview.pct / 100, { style: 'percent' }),
                })}
              </span>
            </p>
            <p className="type-meta opacity-80">{preview('more')}</p>
          </>
        ) : (
          <>
            <p className="type-post-title">{t('title')}</p>
            <p className="type-meta opacity-80">{t('waiting')}</p>
          </>
        )}
        <p className="type-meta opacity-80">
          {t('answered', { answered: live.answered, total: live.total })}
        </p>
      </section>
      <QuizSectionsCard sections={live.sections} />
    </>
  )
}
