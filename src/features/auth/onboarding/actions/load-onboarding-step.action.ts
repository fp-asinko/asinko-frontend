'use server'

import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import {
  getGroupSuggestions,
  getOnboardingQuestions,
  getOwnIdentity,
  getPeopleSuggestions,
  getQuizEntryOf,
} from '../lib/onboarding-api'
import type { OnboardingStepData } from '../onboarding.types'
import { parseOnboardingParams } from '../schemas/onboarding-params.schema'

const failed = { ok: false, error: 'api.errors.UNAVAILABLE' } as const

/**
 * A step's data for the onboarding in the modal (specs/onboarding R2-3): data, not rendered UI,
 * since an action cannot send client components the browser has not loaded. Each comes with the
 * identity that orders the steps (R3-1): the modal can open on any of them. A public endpoint: the
 * step is checked as in the page's URL, and the session here.
 */
export async function loadOnboardingStep(raw: {
  step?: unknown
}): Promise<ActionResult<OnboardingStepData>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const { step } = parseOnboardingParams({ step: raw?.step })
  const identity = getOwnIdentity(viewer.id)

  if (step === 'questions') {
    const [questions, own, quiz] = await Promise.all([
      getOnboardingQuestions(),
      identity,
      getQuizEntryOf(viewer.id),
    ])
    return questions.ok
      ? { ok: true, data: { step, questions: questions.data, quiz, identity: own } }
      : failed
  }
  if (step === 'groups') {
    const [groups, own] = await Promise.all([getGroupSuggestions(), identity])
    return groups.ok ? { ok: true, data: { step, groups: groups.data, identity: own } } : failed
  }
  const [people, own] = await Promise.all([getPeopleSuggestions(), identity])
  return people.ok ? { ok: true, data: { step, people: people.data, identity: own } } : failed
}
