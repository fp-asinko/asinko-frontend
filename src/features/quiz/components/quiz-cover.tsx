import { useTranslations } from 'next-intl'
import type { Ref } from 'react'
import { MysteryMark } from '@/components/ui/mystery-mark'
import { quizMinutes } from '../lib/quiz-progress'
import { PRIMARY_PILL, SCREEN_TITLE } from './pills'

/**
 * The cover, the first time (QZ-03): what it is and how long it takes, with the backend's total
 * (12 questions in `dev`, 50 with the final content). Start goes to the first question.
 */
export function QuizCover({
  total,
  onStart,
  titleRef,
}: {
  total: number
  onStart: () => void
  titleRef?: Ref<HTMLHeadingElement>
}) {
  const t = useTranslations('quiz.cover')
  return (
    <section className="flex stagger flex-col items-start gap-4">
      <MysteryMark className="size-16 text-[1.625rem] motion-safe:animate-emblem-in" />
      <p className="type-meta font-semibold tracking-[0.06em] text-muted-foreground uppercase">
        {t('label')}
      </p>
      <h1 ref={titleRef} tabIndex={-1} className={SCREEN_TITLE}>
        {t('title')}
      </h1>
      <p className="type-post-body text-muted-foreground">{t('body')}</p>
      <p className="type-action">{t('length', { total, minutes: quizMinutes(total) })}</p>
      <button type="button" onClick={onStart} className={PRIMARY_PILL}>
        {t('start')}
      </button>
    </section>
  )
}
