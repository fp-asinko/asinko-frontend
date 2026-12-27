'use client'

import { ChevronLeftIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { Link, useRouter } from '@/i18n/navigation'
import { quizMinutes } from '@/lib/quiz-length'
import { restartQuiz } from '../actions/restart-quiz.action'
import { saveQuizAnswer } from '../actions/save-quiz-answer.action'
import { publishQuizLive } from '../lib/quiz-live'
import { initialScreen, nextIndex, quizSections, resumeIndex } from '../lib/quiz-progress'
import { UNAUTHENTICATED_KEY } from '../quiz.constants'
import type { QuizContent, QuizProgress, QuizScreen } from '../quiz.types'
import { QUIET_PILL } from './pills'
import { QuizCover } from './quiz-cover'
import { QuizPreviewCard } from './quiz-preview-card'
import { QuizQuestion } from './quiz-question'
import { QuizResult } from './quiz-result'
import { QuizSections } from './quiz-sections'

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
  const total = questions.length
  const position = t('question.progress', { current: index + 1, total })

  // The right column's panel follows the progress (quiz-aside.tsx), and forgets it on leaving.
  const sections = useMemo(
    () => quizSections(questions, content.dimensions, progress.answers, index),
    [questions, content.dimensions, progress.answers, index],
  )
  useEffect(() => {
    publishQuizLive({
      preview: progress.preview,
      answered: progress.answered,
      total,
      sections,
      screen,
    })
  }, [progress, total, sections, screen])
  useEffect(() => () => publishQuizLive(null), [])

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
    <div className="flex flex-1 flex-col gap-6">
      {screen === 'cover' && (
        <QuizCover
          total={questions.length}
          dimensions={content.dimensions}
          titleRef={title}
          onStart={() => go(() => setScreen('question'))}
        />
      )}

      {screen === 'question' && question && (
        // From md it fills the height: the top, then the question in the middle, then its buttons.
        <div className="flex flex-col gap-6 md:flex-1">
          {/* Arrives once, from the cover; it stays while the questions change. */}
          <div className="flex stagger flex-col gap-6">
            <div className="flex items-center gap-3">
              <Link href={profilePath} className={`${QUIET_PILL} -ml-3`}>
                <ChevronLeftIcon aria-hidden className="size-4" />
                {t('question.profile')}
              </Link>
              <span className="ml-auto type-meta text-muted-foreground">
                {progress.answered === 0
                  ? t('cover.length', { total, minutes: quizMinutes(total) })
                  : t('question.saved', { answered: progress.answered, total })}
              </span>
            </div>
            <QuizSections
              sections={sections}
              label={t('question.progressLabel')}
              valueText={position}
              current={index + 1}
              total={total}
            />
          </div>
          {/* From lg it is the right column's panel (quiz-aside.tsx). */}
          {progress.preview && (
            <div className="lg:hidden">
              <QuizPreviewCard preview={progress.preview} />
            </div>
          )}
          <QuizQuestion
            key={question.id}
            question={question}
            position={position}
            value={chosen ?? progress.answers[question.id]}
            saving={saving}
            error={error}
            onChoose={choose}
            onRetry={() => chosen && choose(chosen)}
            onBack={index > 0 ? () => go(() => setIndex(index - 1)) : undefined}
            onNext={
              progress.answers[question.id] && index < total - 1
                ? () => go(() => setIndex(index + 1))
                : undefined
            }
            titleRef={title}
          />
        </div>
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
