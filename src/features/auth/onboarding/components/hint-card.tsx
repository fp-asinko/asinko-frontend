'use client'

import { ChevronRightIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useId, useRef } from 'react'
import { useGateDialog } from '@/components/organisms/auth-gate'
import { MysteryMark } from '@/components/ui/mystery-mark'
import { Link } from '@/i18n/navigation'
import { quizPath } from '@/i18n/quiz-path'
import type { Locale } from '@/i18n/routing'
import { quizMinutes } from '@/lib/quiz-length'
import { cn } from '@/lib/utils'
import type { QuizEntry } from '../onboarding.types'

/**
 * The hint after the questions (specs/onboarding OB3-07, R3-Q2): the sepia "?" (MysteryMark), never
 * a name, a face or a percent, and "soon you'll find out who". Its title takes the focus, so the
 * screen reader hears that the answers were saved and what came of them.
 */
export function HintCard({
  headingLevel = 3,
  panel = false,
  quiz = null,
}: {
  /** Under the step's title: an h2 in the modal (its title), an h1 on the page. */
  headingLevel?: 2 | 3
  /** The modal's dark panel shows the portrait from lg (R3-12): here, only below. */
  panel?: boolean
  /**
   * With the investor quiz on (specs/investor-quiz QZ-14): "to find out, complete the quiz" and
   * its box, a link to its page. In the modal, the link closes it without ending the onboarding:
   * "Complete your profile" brings it back.
   */
  quiz?: QuizEntry | null
}) {
  const t = useTranslations('onboarding.questions')
  const locale = useLocale() as Locale
  const gate = useGateDialog()
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const titleId = useId()
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const focus = () => title.current?.focus({ preventScroll: true })
    focus()
    // In the modal, "See my hint" just left the DOM: Base UI gives the focus to the dialog after
    // this effect, so the title takes it again on the next frame.
    const frame = requestAnimationFrame(focus)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <section aria-labelledby={titleId} className="flex stagger flex-col gap-4">
      <MysteryMark
        className={cn(
          'size-16 text-[1.625rem] motion-safe:animate-emblem-in',
          panel && 'lg:hidden',
        )}
      />
      <div className="flex flex-col gap-1.5">
        <p className="type-meta font-semibold tracking-[0.06em] text-muted-foreground uppercase">
          {t('hint.label')}
        </p>
        {/* Focused only by code (tabIndex -1): no ring. */}
        <Heading
          id={titleId}
          ref={title}
          tabIndex={-1}
          className="text-[1.875rem] leading-[1.15] font-bold tracking-[-0.02em] outline-none lg:text-[2.25rem] lg:leading-[1.1]"
        >
          {t('hint.title')}
        </Heading>
        <p className="mt-1 type-post-body lg:text-[1.0625rem] lg:leading-[1.55]">
          {quiz ? t('hint.quizIntro') : t('hint.soon')}
        </p>
      </div>
      {quiz && (
        <Link
          href={quizPath(locale)}
          onClick={() => gate?.close()}
          className="flex tap items-center gap-3 rounded-xl border bg-surface px-4 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:animate-pop-in"
        >
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="type-action">{t('hint.quizTitle')}</span>{' '}
            <span className="type-meta text-muted-foreground">
              {t('hint.quizLength', { total: quiz.total, minutes: quizMinutes(quiz.total) })}
            </span>
          </span>
          <ChevronRightIcon aria-hidden className="size-4 text-muted-foreground" />
        </Link>
      )}
      <p className="type-meta text-muted-foreground">{t('game')}</p>
    </section>
  )
}
