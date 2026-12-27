import { ArrowLeftRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { Ref } from 'react'
import { MysteryMark } from '@/components/ui/mystery-mark'
import { quizMinutes } from '@/lib/quiz-length'
import type { QuizDimension } from '../quiz.types'
import { EYEBROW, PRIMARY_PILL, SCREEN_TITLE } from './pills'

/**
 * The cover, the first time (QZ-03): what it is and how long it takes, with the backend's total
 * (12 questions in `dev`, 50 with the final content). Start goes to the first question. From the
 * top, and under Start what you'll find out: each dimension with its two ends, as the content
 * sends them (Juan, 2026-12-27: centred it floated, and from the top it left the bottom empty).
 */
export function QuizCover({
  total,
  dimensions,
  onStart,
  titleRef,
}: {
  total: number
  dimensions: readonly QuizDimension[]
  onStart: () => void
  titleRef?: Ref<HTMLHeadingElement>
}) {
  const t = useTranslations('quiz.cover')
  return (
    <section className="flex stagger flex-col items-start gap-4">
      <MysteryMark className="size-16 text-[1.625rem] motion-safe:animate-emblem-in" />
      <p className={EYEBROW}>{t('label')}</p>
      <h1 ref={titleRef} tabIndex={-1} className={SCREEN_TITLE}>
        {t('title')}
      </h1>
      <p className="type-post-body text-muted-foreground">{t('body')}</p>
      <p className="type-action">{t('length', { total, minutes: quizMinutes(total) })}</p>
      <button type="button" onClick={onStart} className={PRIMARY_PILL}>
        {t('start')}
      </button>
      {dimensions.length > 0 && (
        <div className="mt-6 flex w-full flex-col gap-3">
          <h2 className={EYEBROW}>{t('discover')}</h2>
          <ul className="flex flex-col gap-2">
            {dimensions.map((dimension) => (
              <li
                key={dimension.slug}
                className="flex flex-col gap-1 rounded-xl bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <span className="type-post-body font-semibold">{dimension.name}</span>
                <span className="sr-only">
                  {t('range', { left: dimension.leftLabel, right: dimension.rightLabel })}
                </span>
                <span
                  aria-hidden
                  className="flex items-center gap-2 type-small text-muted-foreground"
                >
                  {dimension.leftLabel}
                  <ArrowLeftRight className="size-3.5 shrink-0 text-faint" />
                  {dimension.rightLabel}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
