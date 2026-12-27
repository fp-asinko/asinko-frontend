import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type Ref } from 'react'
import { ChoiceGroup } from '@/components/molecules/choice-group'
import type { QuizQuestion as Question } from '../quiz.types'
import { EYEBROW, QUIET_PILL, SCREEN_TITLE } from './pills'

/**
 * One question (QZ-05 to QZ-07), as the simulation: "Question N of M" over the text, which is the
 * radio group's label, its options in the backend's order as boxes one under the other, and
 * Previous and Next under them. Whatever its `kind`, the screen is the same. While saving, the
 * options and the buttons wait (aria-disabled): no double send. A radio group says nothing when
 * its chosen option is tapped again, so retrying and moving on with the same answer have their
 * own buttons.
 */
export function QuizQuestion({
  question,
  position,
  value,
  saving,
  error,
  onChoose,
  onRetry,
  onBack,
  onNext,
  titleRef,
}: {
  question: Question
  /** "Question N of M". */
  position: string
  value: string | undefined
  saving: boolean
  /** Saving failed: said on top, with what was chosen. */
  error: string | null
  onChoose: (optionId: string) => void
  /** With the error: saves what was chosen again. */
  onRetry: () => void
  /** The question before; none on the first, where Previous shows disabled. */
  onBack?: () => void
  /** With an answer already saved (after Previous): the next question, without saving. */
  onNext?: () => void
  titleRef?: Ref<HTMLHeadingElement>
}) {
  const t = useTranslations('quiz.question')
  const titleId = useId()
  const errorId = useId()
  return (
    <section className="flex flex-col gap-5 md:flex-1">
      {/* The question arrives in steps, as the simulation's (stagger): the number and the text,
          then the options one after another. In the middle of the height from md. */}
      <div className="flex stagger flex-col gap-5 md:flex-1 md:justify-center">
        {error && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p id={errorId} role="alert" className="type-ui text-destructive">
              {error}
            </p>
            <button
              type="button"
              aria-disabled={saving || undefined}
              onClick={() => !saving && onRetry()}
              className={`${QUIET_PILL} -ml-3`}
            >
              {t('retry')}
            </button>
          </div>
        )}
        <div className="flex flex-col gap-2">
          <p className={EYEBROW}>{position}</p>
          <h1 id={titleId} ref={titleRef} tabIndex={-1} className={SCREEN_TITLE}>
            {question.text}
          </h1>
        </div>
        <div
          aria-disabled={saving || undefined}
          className="stagger aria-disabled:pointer-events-none"
        >
          <ChoiceGroup
            labelledBy={titleId}
            describedBy={error ? errorId : undefined}
            options={question.options.map((option) => ({ value: option.id, label: option.text }))}
            value={value}
            onChange={(optionId) => {
              if (!saving) onChoose(optionId)
            }}
            size="list"
            required
          />
        </div>
      </div>
      <div className="flex items-center">
        <button
          type="button"
          disabled={!onBack}
          aria-disabled={saving || undefined}
          onClick={() => !saving && onBack?.()}
          className={`${QUIET_PILL} -ml-3 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted-foreground disabled:active:scale-100`}
        >
          <ArrowLeftIcon aria-hidden className="size-4" />
          {t('back')}
        </button>
        {onNext && !error && (
          <button
            type="button"
            aria-disabled={saving || undefined}
            onClick={() => !saving && onNext()}
            className={`${QUIET_PILL} -mr-3 ml-auto`}
          >
            {t('next')}
            <ArrowRightIcon aria-hidden className="size-4" />
          </button>
        )}
      </div>
      <p role="status" className="sr-only">
        {saving ? t('saving') : ''}
      </p>
    </section>
  )
}
