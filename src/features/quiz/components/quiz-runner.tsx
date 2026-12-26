'use client'

import { ArrowLeftIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { StepProgress } from '@/components/molecules/step-progress'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { Link, useRouter } from '@/i18n/navigation'
import { restartQuiz } from '../actions/restart-quiz.action'
import { saveQuizAnswer } from '../actions/save-quiz-answer.action'
import { initialScreen, nextIndex, resumeIndex } from '../lib/quiz-progress'
import { UNAUTHENTICATED_KEY } from '../quiz.constants'
import type { QuizContent, QuizProgress, QuizScreen } from '../quiz.types'
import { QUIET_PILL } from './pills'
import { QuizCover } from './quiz-cover'
import { QuizPreviewCard } from './quiz-preview-card'
import { QuizQuestion } from './quiz-question'
import { QuizResult } from './quiz-result'

/** How long the chosen option shows before the next question (design § 5), from the tap. */
export const ADVANCE_MS = 350

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * The quiz (specs/investor-quiz § 5): cover → one question per screen → result. Choosing saves
 * (one answer per request, D-04) and moves on to the next open question; the new progress (the
 * preview, the result) is what the save answers. Back goes to the one before with its answer.
 * The focus goes to each new screen's title.
 */
export function QuizRunner({
  content,
  initialProgress,
  profilePath,
}: {
  content: QuizContent
  initialProgress: QuizProgress
  /** The viewer's profile, for "Continue later" and "See my profile". */
  profilePath: string
}) {
  const t = useTranslations('quiz')
  const { openGate } = useAuthGate()
  const { questions } = content
  const [progress, setProgress] = useState(initialProgress)
  const [screen, setScreen] = useState<QuizScreen>(() => initialScreen(initialProgress))
  const [index, setIndex] = useState(() => resumeIndex(questions, initialProgress.answers))
  const [chosen, setChosen] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const wrote = useRef(false)
  const router = useRouter()
  const question = questions[index]

  // The router keeps a visited page 30 s (staleTimes, specs/feed-navigation FN-04): coming back
  // within them would show the quiz as it arrived, without the answers since. Leaving after a
  // write clears that cache once (design § 5), instead of a render of the page per answer.
  useEffect(
    () => () => {
      if (wrote.current) router.refresh()
    },
    [router],
  )

  // The new screen's title takes the focus (QZ-17), only after the person moved: not on arrival.
  useEffect(() => {
    if (moved.current) title.current?.focus()
  }, [screen, index])

  function go(next: () => void) {
    moved.current = true
    setChosen(null)
    setError(null)
    next()
  }

  async function choose(optionId: string) {
    if (saving || !question) return
    setChosen(optionId)
    setError(null)
    setSaving(true)
    const started = Date.now()
    const saved = await saveQuizAnswer({ questionId: question.id, optionId })
    if (!saved.ok) {
      setSaving(false)
      if (saved.error === UNAUTHENTICATED_KEY) openGate('login')
      // A refused answer and a network error say the same (design § 6).
      setError(t('errors.save'))
      return
    }
    wrote.current = true
    // The chosen option shows for a moment; a slow save waits no more.
    await wait(Math.max(0, ADVANCE_MS - (Date.now() - started)))
    setSaving(false)
    setProgress(saved.data)
    if (saved.data.result) {
      go(() => setScreen('result'))
      return
    }
    const following = nextIndex(questions, saved.data.answers, index)
    if (following !== null) go(() => setIndex(following))
    else setChosen(null)
  }

  async function redo(): Promise<boolean> {
    const done = await restartQuiz()
    if (!done.ok) {
      if (done.error === UNAUTHENTICATED_KEY) openGate('login')
      return false
    }
    wrote.current = true
    go(() => {
      setProgress({ ...progress, answered: 0, answers: {}, preview: null, result: null })
      setIndex(0)
      setScreen('question')
    })
    return true
  }

  return (
    <div className="flex flex-col gap-6">
      {screen === 'cover' && (
        <QuizCover
          total={questions.length}
          titleRef={title}
          onStart={() => go(() => setScreen('question'))}
        />
      )}

      {screen === 'question' && question && (
        <>
          <div className="flex items-center gap-2">
            {index > 0 ? (
              <button
                type="button"
                aria-disabled={saving || undefined}
                onClick={() => !saving && go(() => setIndex(index - 1))}
                className={`${QUIET_PILL} -ml-3`}
              >
                <ArrowLeftIcon aria-hidden className="size-4" />
                {t('question.back')}
              </button>
            ) : (
              <span aria-hidden className="h-11 md:h-10" />
            )}
            <Link href={profilePath} className={`${QUIET_PILL} -mr-3 ml-auto`}>
              {t('question.later')}
            </Link>
          </div>
          <StepProgress
            current={index + 1}
            total={questions.length}
            label={t('question.progressLabel')}
            valueText={t('question.progress', { current: index + 1, total: questions.length })}
          />
          <QuizQuestion
            key={question.id}
            question={question}
            value={chosen ?? progress.answers[question.id]}
            saving={saving}
            error={error}
            onChoose={choose}
            onRetry={() => chosen && choose(chosen)}
            onNext={
              progress.answers[question.id] && index < questions.length - 1
                ? () => go(() => setIndex(index + 1))
                : undefined
            }
            titleRef={title}
          />
          {progress.preview && <QuizPreviewCard preview={progress.preview} />}
        </>
      )}

      {screen === 'result' && progress.result && (
        <QuizResult
          result={progress.result}
          dimensions={content.dimensions}
          profilePath={profilePath}
          onRedo={redo}
          titleRef={title}
        />
      )}

      {/* On every screen (QZ-10). */}
      <p className="type-meta text-muted-foreground">{t('game')}</p>
    </div>
  )
}
