'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { flushSync } from 'react-dom'
import { ChoiceGroup } from '@/components/molecules/choice-group'
import { saveOnboardingAnswers } from '../actions/save-onboarding-answers.action'
import { answerQuestion, visibleQuestions } from '../lib/questions'
import type { Loaded, OnboardingQuestion, QuestionAnswers, QuizEntry } from '../onboarding.types'
import { HintCard } from './hint-card'
import { PRIMARY_PILL, QUIET_PILL, SCROLL } from './pills'

/**
 * The three questions and their hint (specs/onboarding OB3-05 to OB3-08, R3-3). One radio group
 * per visible question; a question with `showIf` shows when its condition holds, and loses its
 * answer when it stops holding. "See my hint" waits for every visible question, saves them and
 * shows the hint; Skip goes on without saving. Redo, on the hint, goes back to the questions with
 * the answers chosen (OB3-07b). A refused answer marks its question; another
 * failure is said on top, and what was chosen stays.
 */
export function QuestionsStep({
  questions,
  onContinue,
  busy = false,
  headingLevel = 3,
  onProgress,
  panel = false,
  quiz = null,
}: {
  questions: Loaded<OnboardingQuestion[]>
  /** To the next step: after the hint, on Skip, or when the questions did not load. */
  onContinue: () => void
  /** The onboarding is ending: the buttons wait (aria-disabled). */
  busy?: boolean
  /** The hint's title level: an h2 on the page, under its h1. */
  headingLevel?: 2 | 3
  /** How many visible questions are answered, and whether the hint shows: for the panel (R3-12). */
  onProgress?: (progress: { answered: number; total: number; revealed: boolean }) => void
  /** Beside the modal's dark panel, which shows the hint's portrait from lg (R3-12). */
  panel?: boolean
  /** The investor quiz's entry in the hint, with the flag on (specs/investor-quiz QZ-14). */
  quiz?: QuizEntry | null
}) {
  const t = useTranslations('onboarding')
  const ids = useId()
  const [answers, setAnswers] = useState<QuestionAnswers>({})
  const [refused, setRefused] = useState<readonly string[]>([])
  const [failed, setFailed] = useState(false)
  const [hinted, setHinted] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [pending, startTransition] = useTransition()
  const scroll = useRef<HTMLDivElement>(null)
  const list = questions.ok ? questions.data : []
  const visible = visibleQuestions(list, answers)
  const complete = visible.every((question) => answers[question.id] !== undefined)
  const waiting = busy || pending
  const answered = visible.filter((question) => answers[question.id] !== undefined).length

  useEffect(() => {
    onProgress?.({ answered, total: visible.length, revealed })
  }, [onProgress, answered, visible.length, revealed])

  // Back to the questions with the answers chosen (OB3-07b). Redo leaves the DOM, so the focus
  // goes to the first answer; in the modal, Base UI gives it to the dialog after this, so it is
  // set again on the next frame (as the hint's title).
  const redo = () => {
    if (busy) return
    flushSync(() => setRevealed(false))
    const focus = () =>
      scroll.current
        ?.querySelector<HTMLElement>('[data-slot=radio-group-item][data-checked]')
        ?.focus()
    focus()
    requestAnimationFrame(focus)
  }

  if (revealed) {
    return (
      <div className="flex flex-col gap-5 lg:min-h-0 lg:flex-1">
        {/* In the modal's column from lg, the hint sits in the middle of the height left. */}
        <div className="flex flex-col motion-safe:animate-fade-up lg:flex-1 lg:justify-center">
          <HintCard headingLevel={headingLevel} panel={panel} quiz={quiz} />
        </div>
        <div className="mt-auto flex items-center justify-between gap-3">
          <button
            type="button"
            className={`${QUIET_PILL} -ml-3`}
            aria-disabled={busy || undefined}
            onClick={redo}
          >
            {t('questions.redo')}
          </button>
          <button
            type="button"
            className={PRIMARY_PILL}
            aria-disabled={busy || undefined}
            onClick={() => !busy && onContinue()}
          >
            {t('continue')}
          </button>
        </div>
      </div>
    )
  }

  if (list.length === 0) {
    return (
      <div className="flex flex-col gap-5 lg:min-h-0 lg:flex-1">
        <p className="type-ui text-muted-foreground">{t('questions.failed')}</p>
        <div className="mt-auto flex justify-end">
          <button
            type="button"
            className={PRIMARY_PILL}
            aria-disabled={busy || undefined}
            onClick={() => !busy && onContinue()}
          >
            {t('continue')}
          </button>
        </div>
      </div>
    )
  }

  const see = () => {
    if (waiting) return
    if (!complete) {
      setHinted(true)
      return
    }
    setFailed(false)
    startTransition(async () => {
      const result = await saveOnboardingAnswers({
        answers: visible.flatMap((question) => {
          const optionId = answers[question.id]
          return optionId ? [{ questionId: question.id, optionId }] : []
        }),
      }).catch(() => ({ ok: false, error: '', fieldErrors: undefined }) as const)
      if (result.ok) {
        setRevealed(true)
        return
      }
      const marked = Object.keys(result.fieldErrors ?? {})
      setRefused(marked)
      setFailed(marked.length === 0)
    })
  }

  return (
    <div className="flex flex-col gap-4.5 lg:min-h-0 lg:flex-1">
      <div ref={scroll} className={`${SCROLL} stagger gap-4.5`}>
        {/* Always there, so the screen reader hears the failure when it comes. */}
        <p role="alert" className="type-ui text-destructive empty:hidden">
          {failed ? t('questions.errors.failed') : null}
        </p>

        {visible.map((question) => {
          const labelId = `${ids}-${question.id}`
          const invalid = refused.includes(question.id)
          return (
            <div key={question.id} className="flex flex-col gap-2">
              <p id={labelId} className="type-post-body font-bold">
                {question.text}
              </p>
              <ChoiceGroup
                labelledBy={labelId}
                describedBy={invalid ? `${labelId}-error` : undefined}
                options={question.options.map((option) => ({
                  value: option.id,
                  label: option.text,
                }))}
                value={answers[question.id]}
                onChange={(optionId) => {
                  setAnswers((previous) => answerQuestion(list, previous, question.id, optionId))
                  setRefused((previous) => previous.filter((id) => id !== question.id))
                  setHinted(false)
                }}
                invalid={invalid}
                required
                size="grid"
              />
              {invalid && (
                <p id={`${labelId}-error`} className="type-meta text-destructive">
                  {t('questions.errors.invalid')}
                </p>
              )}
            </div>
          )
        })}

        <p className="type-meta text-muted-foreground">{t('questions.game')}</p>
      </div>

      <div className="mt-auto flex items-start justify-between gap-3">
        <button
          type="button"
          className={`${QUIET_PILL} -ml-3`}
          aria-disabled={waiting || undefined}
          onClick={() => !waiting && onContinue()}
        >
          {t('skip')}
        </button>
        <div className="flex flex-col items-end gap-2">
          <button
            type="button"
            className={PRIMARY_PILL}
            aria-disabled={waiting || !complete || undefined}
            aria-describedby={hinted ? `${ids}-hint` : undefined}
            onClick={see}
          >
            {t('questions.see')}
          </button>
          <p id={`${ids}-hint`} aria-live="polite" className="type-meta text-muted-foreground">
            {hinted ? t('questions.answerAll') : null}
          </p>
        </div>
      </div>
    </div>
  )
}
