'use client'

import { ArrowLeftIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useGateDialog, type OnboardingStart } from '@/components/organisms/auth-gate'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { finishOnboarding } from '../actions/finish-onboarding.action'
import { loadOnboardingStep } from '../actions/load-onboarding-step.action'
import { nextStep, stepOrder, stepPosition } from '../lib/onboarding-steps'
import type {
  GroupSuggestion,
  Identity,
  Loaded,
  OnboardingStep,
  OnboardingStepData,
  PersonSuggestion,
} from '../onboarding.types'
import { GroupList } from './group-list'
import { InterestsLine } from './interest-pills'
import { JoinedCount } from './joined-count'
import { NextStepButton } from './next-step-button'
import { OnboardingAside, type QuizProgress } from './onboarding-aside'
import { PeopleList } from './people-list'
import { QUIET_PILL, SCROLL, STEP_TITLE } from './pills'
import { QuestionsStep } from './questions-step'
import { StepProgress } from './step-progress'
import { StepSkeleton } from './step-skeleton'

/**
 * The onboarding in the account modal (specs/onboarding R2-1 to R2-4, R3-1): the questions, then
 * groups and people in the order the identity sets (with your name, people first), and from lg the
 * dark panel beside them (R3-6). The step lives in this component's state, not in the URL (D-10).
 * Each step's data comes from `loadOnboardingStep`, with the identity; coming back shows what was
 * already loaded. Finishing, and closing the modal, end it (`finishOnboarding`, D-09), and then
 * `onDone` says where to go. A failed mark does not stop anyone (OB-11).
 */
export function OnboardingDialog({
  start,
  onDone,
}: {
  start: OnboardingStart
  /** After marking it done: where to go is the modal's call (R2-4). */
  onDone: () => void
}) {
  const t = useTranslations('onboarding')
  const setCloseHandler = useGateDialog()?.setCloseHandler
  const [step, setStep] = useState<OnboardingStep>(start)
  const [loaded, setLoaded] = useState<Partial<Record<OnboardingStep, Loaded<OnboardingStepData>>>>(
    {},
  )
  const [finishing, setFinishing] = useState(false)
  // What the questions tell the panel (R3-12).
  const [quiz, setQuiz] = useState<QuizProgress>({ answered: 0, total: 0, revealed: false })
  const data = loaded[step]

  useEffect(() => {
    if (loaded[step]) return
    let live = true
    loadOnboardingStep({ step })
      .catch(() => ({ ok: false }) as const)
      .then((result) => {
        if (!live) return
        setLoaded((previous) => ({
          ...previous,
          [step]: result.ok ? { ok: true, data: result.data } : { ok: false },
        }))
      })
    return () => {
      live = false
    }
  }, [loaded, step])

  // Every step brings the identity; until one loads, the order with your name's.
  const identity: Identity =
    Object.values(loaded).flatMap((each) => (each?.ok ? [each.data.identity] : []))[0] ?? 'REAL'
  const groups: GroupSuggestion[] =
    loaded.groups?.ok && loaded.groups.data.step === 'groups' ? loaded.groups.data.groups : []
  const people: PersonSuggestion[] =
    loaded.people?.ok && loaded.people.data.step === 'people' ? loaded.people.data.people : []

  // The latest onDone, so the close handler stays the same while the modal renders again.
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })
  const ended = useRef(false)
  const finish = useCallback(() => {
    if (ended.current) return
    ended.current = true
    setFinishing(true)
    void finishOnboarding()
      .catch(() => null)
      .then(() => done.current())
  }, [])

  // The modal's × (and Esc, and the backdrop) is Skip all (OB-11 rev. 2).
  useEffect(() => {
    setCloseHandler?.(finish)
    return () => setCloseHandler?.(null)
  }, [setCloseHandler, finish])

  // Each step's title takes the focus, so the screen reader says where it is (design § 9).
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const focus = () => title.current?.focus({ preventScroll: true })
    focus()
    // Coming from "Complete your profile", its Continue just left the DOM: Base UI gives the
    // focus to the dialog after this effect, so the title takes it again on the next frame.
    const frame = requestAnimationFrame(focus)
    return () => cancelAnimationFrame(frame)
  }, [step])

  const order = stepOrder(identity)
  const previous = order[order.indexOf(step) - 1]
  const following = nextStep(step, identity)
  const position = stepPosition(step, identity)
  const go = (to: OnboardingStep) => {
    if (!finishing) setStep(to)
  }
  const onward = () => (following ? go(following) : finish())
  const onwardLabel = t(following ? 'continue' : 'finish')

  return (
    // From lg, the modal's whole height: the list in the middle scrolls, the button stays at the
    // bottom (R3-12).
    <div className="flex flex-col lg:h-full lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-4.5 lg:min-h-0 lg:px-8 lg:py-7">
        {/* Room on the right for the modal's ×, below lg (from lg it sits over the panel). */}
        <div className="flex min-h-11 items-center gap-2 pr-10 md:min-h-10 lg:pr-0">
          {previous && (
            <button
              type="button"
              className={`${QUIET_PILL} -ml-3`}
              aria-disabled={finishing || undefined}
              onClick={() => go(previous)}
            >
              <ArrowLeftIcon aria-hidden className="size-4" />
              {t('back')}
            </button>
          )}
          <StepProgress current={position.current} total={position.total} />
        </div>

        {/* Says when a step could not load: always there, so the screen reader hears the change. */}
        <p aria-live="polite" className="sr-only">
          {data && !data.ok ? t(`${step}.failed`) : null}
        </p>

        <div
          key={step}
          aria-busy={!data || finishing}
          className="flex flex-col gap-4.5 motion-safe:animate-fade-up lg:min-h-0 lg:flex-1"
        >
          {/* With the hint, its own title takes the column: the step's stays for the screen reader
              (the dialog's name), as the simulation (R3-12). */}
          <div
            className={step === 'questions' && quiz.revealed ? 'sr-only' : 'flex flex-col gap-1.5'}
          >
            <DialogTitle ref={title} tabIndex={-1} className={STEP_TITLE}>
              {t(`${step}.title`)}
            </DialogTitle>
            <DialogDescription className="type-ui text-muted-foreground">
              {t(`${step}.intro`)}
            </DialogDescription>
          </div>

          {!data ? (
            <StepSkeleton step={step} />
          ) : step === 'questions' ? (
            <QuestionsStep
              questions={
                data.ok && data.data.step === 'questions'
                  ? { ok: true, data: data.data.questions }
                  : { ok: false }
              }
              onContinue={onward}
              busy={finishing}
              onProgress={setQuiz}
              panel
              quiz={data.ok && data.data.step === 'questions' ? data.data.quiz : null}
            />
          ) : (
            <div className="flex flex-col gap-4 lg:min-h-0 lg:flex-1">
              <div className={SCROLL}>
                {step === 'groups' ? (
                  <>
                    <InterestsLine groups={groups} />
                    <GroupList
                      groups={data.ok ? { ok: true, data: groups } : { ok: false }}
                      count={false}
                    />
                  </>
                ) : (
                  <PeopleList
                    people={data.ok ? { ok: true, data: people } : { ok: false }}
                    identity={identity}
                  />
                )}
              </div>
              <div className="mt-auto flex items-center justify-between gap-3">
                {step === 'groups' && groups.length > 0 ? (
                  <JoinedCount slugs={groups.map((group) => group.slug)} />
                ) : (
                  <span />
                )}
                <NextStepButton
                  slugs={
                    step === 'groups'
                      ? groups.map((group) => group.slug)
                      : people.map((person) => person.channelSlug)
                  }
                  label={onwardLabel}
                  onNext={onward}
                  busy={finishing}
                />
              </div>
            </div>
          )}
        </div>
      </div>
      <OnboardingAside step={step} groups={groups} people={people} quiz={quiz} />
    </div>
  )
}
