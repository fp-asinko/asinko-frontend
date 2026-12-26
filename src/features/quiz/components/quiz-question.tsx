import { useTranslations } from 'next-intl'
import { useId, type Ref } from 'react'
import { ChoiceGroup } from '@/components/molecules/choice-group'
import type { QuizQuestion as Question } from '../quiz.types'
import { SCREEN_TITLE } from './pills'

/**
 * One question (QZ-05 to QZ-07): the text as the radio group's label and its options in the
 * backend's order, one under the other. Whatever its `kind`, the screen is the same. While saving,
 * the options wait (aria-disabled): no double send.
 */
export function QuizQuestion({
  question,
  value,
  saving,
  error,
  onChoose,
  titleRef,
}: {
  question: Question
  value: string | undefined
  saving: boolean
  /** Saving failed: said on top, with what was chosen. */
  error: string | null
  onChoose: (optionId: string) => void
  titleRef?: Ref<HTMLHeadingElement>
}) {
  const t = useTranslations('quiz.question')
  const titleId = useId()
  const errorId = useId()
  return (
    <section className="flex flex-col gap-5 motion-safe:animate-fade-up">
      {error && (
        <p id={errorId} role="alert" className="type-ui text-destructive">
          {error}
        </p>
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
      <p role="status" className="sr-only">
        {saving ? t('saving') : ''}
      </p>
    </section>
  )
}
