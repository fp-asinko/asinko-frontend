'use client'

import { ArrowLeftIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useGateDialog, type OnboardingStart } from '@/components/organisms/auth-gate'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { finishOnboarding } from '../actions/finish-onboarding.action'
import { loadOnboardingStep } from '../actions/load-onboarding-step.action'
import { ONBOARDING_STEPS } from '../onboarding.constants'
import type { Loaded, OnboardingStep, OnboardingStepData } from '../onboarding.types'
import { ContinueButton } from './continue-button'
import { GroupList } from './group-list'
import { PeopleList } from './people-list'
import { PRIMARY_PILL, QUIET_PILL } from './pills'
import { StepProgress } from './step-progress'
import { StepSkeleton } from './step-skeleton'
import { TopicChips } from './topic-chips'

const FIELD = 'topics'

// The topics do not change with the picks; the groups and the people do.
const keyOf = (step: OnboardingStep, topics: readonly string[]) =>
  step === 'interests' ? step : `${step}:${topics.join(',')}`

/**
 * The onboarding in the account modal (specs/onboarding R2-1 to R2-4): the page's three steps,
 * with the step and the topics in this component's state, not in the URL (D-10). Each step's data
 * comes from `loadOnboardingStep`; coming back shows what was already loaded. Finish, Skip on the
 * last step and closing the modal end it (`finishOnboarding`, D-09), and then `onDone` says where
 * to go. A failed mark does not stop anyone (OB-11).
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
  const [topics, setTopics] = useState<readonly string[]>([])
  const [loaded, setLoaded] = useState<Record<string, Loaded<OnboardingStepData>>>({})
  const [finishing, setFinishing] = useState(false)
  const key = keyOf(step, topics)
  const data = loaded[key]

  useEffect(() => {
    if (loaded[key]) return
    let live = true
    loadOnboardingStep({ step, topics })
      .catch(() => ({ ok: false }) as const)
      .then((result) => {
        if (!live) return
        setLoaded((previous) => ({
          ...previous,
          [key]: result.ok ? { ok: true, data: result.data } : { ok: false },
        }))
      })
    return () => {
      live = false
    }
  }, [key, loaded, step, topics])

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
    title.current?.focus({ preventScroll: true })
  }, [step])

  const index = ONBOARDING_STEPS.indexOf(step)
  const previous = index > 0 ? ONBOARDING_STEPS[index - 1] : undefined
  const go = (to: OnboardingStep, picked: readonly string[] = topics) => {
    if (finishing) return
    setTopics(picked)
    setStep(to)
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Room on the right for the modal's ×. */}
      <div className="flex min-h-11 items-center gap-2 pr-10 md:min-h-10">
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
        <StepProgress step={step} />
      </div>

      {/* Says when a step could not load: always there, so the screen reader hears the change. */}
      <p aria-live="polite" className="sr-only">
        {data && !data.ok ? t(`${step}.failed`) : null}
      </p>

      <div
        key={step}
        aria-busy={!data || finishing}
        className="flex flex-col gap-5 motion-safe:animate-fade-up"
      >
        <div className="flex flex-col gap-1.5">
          {/* Loose classes, not type-page-title: cn does not merge it with DialogTitle's text-base
              (design-system.md). Focused only by code (tabIndex -1, never by Tab): no ring. */}
          <DialogTitle
            ref={title}
            tabIndex={-1}
            className="text-[1.375rem] leading-[1.3] font-bold outline-none"
          >
            {t(`${step}.title`)}
          </DialogTitle>
          <DialogDescription className="type-ui text-muted-foreground">
            {t(`${step}.intro`)}
          </DialogDescription>
        </div>

        {!data ? (
          <StepSkeleton />
        ) : step === 'interests' ? (
          <form
            className="flex flex-col gap-6"
            onSubmit={(event) => {
              event.preventDefault()
              const picked = new FormData(event.currentTarget)
                .getAll(FIELD)
                .filter((value): value is string => typeof value === 'string')
              go('groups', picked)
            }}
          >
            {data.ok && data.data.step === 'interests' && data.data.topics.length > 0 ? (
              <>
                <TopicChips topics={data.data.topics} picked={topics} name={FIELD} />
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    className={`${QUIET_PILL} -ml-3`}
                    aria-disabled={finishing || undefined}
                    onClick={() => go('groups', [])}
                  >
                    {t('skip')}
                  </button>
                  <ContinueButton
                    label={t('continue')}
                    hint={t('interests.pickOne')}
                    field={FIELD}
                    initialCount={topics.length}
                  />
                </div>
              </>
            ) : (
              <>
                <p className="type-ui text-muted-foreground">{t('interests.failed')}</p>
                <div className="flex justify-end">
                  <button type="submit" className={PRIMARY_PILL}>
                    {t('continue')}
                  </button>
                </div>
              </>
            )}
          </form>
        ) : step === 'groups' ? (
          <div className="flex flex-col gap-4">
            <GroupList
              groups={
                data.ok && data.data.step === 'groups'
                  ? { ok: true, data: data.data.groups }
                  : { ok: false }
              }
            />
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                className={`${QUIET_PILL} -ml-3`}
                aria-disabled={finishing || undefined}
                onClick={() => go('people')}
              >
                {t('skip')}
              </button>
              <button
                type="button"
                className={PRIMARY_PILL}
                aria-disabled={finishing || undefined}
                onClick={() => go('people')}
              >
                {t('continue')}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <PeopleList
              people={
                data.ok && data.data.step === 'people'
                  ? { ok: true, data: data.data.people }
                  : { ok: false }
              }
            />
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                className={`${QUIET_PILL} -ml-3`}
                aria-disabled={finishing || undefined}
                onClick={finish}
              >
                {t('skip')}
              </button>
              <button
                type="button"
                className={PRIMARY_PILL}
                aria-disabled={finishing || undefined}
                onClick={finish}
              >
                {t('finish')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
