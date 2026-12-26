'use client'

import { useRouter } from '@/i18n/navigation'
import { onboardingHref } from '../lib/onboarding-path'
import type { Loaded, OnboardingQuestion, OnboardingStep } from '../onboarding.types'
import { QuestionsStep } from './questions-step'

/**
 * The questions on the page (specs/onboarding R3-1): the modal's step, going on to the next
 * step's address. It needs JavaScript, as saving the answers does.
 */
export function PageQuestionsStep({
  questions,
  onward,
  next,
}: {
  questions: Loaded<OnboardingQuestion[]>
  onward: OnboardingStep
  next: string
}) {
  const router = useRouter()
  return (
    <QuestionsStep
      questions={questions}
      headingLevel={2}
      onContinue={() => router.push(onboardingHref(onward, { next }))}
    />
  )
}
