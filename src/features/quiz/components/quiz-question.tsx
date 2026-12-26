import { ArrowRightIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type Ref } from 'react'
import { ChoiceGroup } from '@/components/molecules/choice-group'
import type { QuizQuestion as Question } from '../quiz.types'
import { QUIET_PILL, SCREEN_TITLE } from './pills'

/**
 * One question (QZ-05 to QZ-07): the text as the radio group's label and its options in the
 * backend's order, one under the other. Whatever its `kind`, the screen is the same. While saving,
 * the options wait (aria-disabled): no double send. A radio group says nothing when its chosen
 * option is tapped again, so retrying and moving on with the same answer have their own buttons.
 */
export function QuizQuestion({
  question,
  value,
  saving,
  error,
  onChoose,
  onRetry,
  onNext,
  titleRef,
}: {
  question: Question
  value: string | undefined
  saving: boolean
  /** Saving failed: said on top, with what was chosen. */
  error: string | null
  onChoose: (optionId: string) => void
  /** With the error: saves what was chosen again. */
  onRetry: () => void
  /** With an answer already saved (after Back): the next question, without saving. */
  onNext?: () => void
  titleRef?: Ref<HTMLHeadingElement>
}) {
  const t = useTranslations('quiz.question')
  const titleId = useId()
  const errorId = useId()
  return (
    <section className="flex flex-col gap-5 motion-safe:animate-fade-up">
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
      <h1 id={titleId} ref={titleRef} tabIndex={-1} className={SCREEN_TITLE}>
        {question.text}
      </h1>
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
          size="grid"
          columns={1}
          required
        />
      </div>
      {onNext && !error && (
        <button
          type="button"
          aria-disabled={saving || undefined}
          onClick={() => !saving && onNext()}
          className={`${QUIET_PILL} -mr-3 self-end`}
        >
          {t('next')}
          <ArrowRightIcon aria-hidden className="size-4" />
        </button>
      )}
      <p role="status" className="sr-only">
        {saving ? t('saving') : ''}
      </p>
    </section>
  )
}
