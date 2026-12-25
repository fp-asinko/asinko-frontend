'use server'

import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import {
  getGroupSuggestions,
  getOnboardingQuestions,
  getOwnIdentity,
  getPeopleSuggestions,
  getTopics,
} from '../lib/onboarding-api'
import type { OnboardingStepData } from '../onboarding.types'
import { parseOnboardingParams } from '../schemas/onboarding-params.schema'

const failed = { ok: false, error: 'api.errors.UNAVAILABLE' } as const

/**
 * A step's data for the onboarding in the modal (specs/onboarding R2-3): data, not rendered UI,
 * since an action cannot send client components the browser has not loaded. A public endpoint:
 * the step and the topics are checked as in the page's URL, and the session here.
 */
export async function loadOnboardingStep(raw: {
  step?: unknown
  topics?: unknown
}): Promise<ActionResult<OnboardingStepData>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  // Revision 3 (R3-1): the questions, with the identity that orders the steps after them.
  if (raw?.step === 'questions') {
    const [questions, identity] = await Promise.all([
      getOnboardingQuestions(),
      getOwnIdentity(viewer.id),
    ])
    return questions.ok
      ? { ok: true, data: { step: 'questions', questions: questions.data, identity } }
      : failed
  }
  const { step, topics } = parseOnboardingParams({ step: raw?.step, topics: raw?.topics })

  if (step === 'interests') {
    const result = await getTopics()
    return result.ok ? { ok: true, data: { step, topics: result.data } } : failed
  }
  if (step === 'groups') {
    const result = await getGroupSuggestions(topics)
    return result.ok ? { ok: true, data: { step, groups: result.data } } : failed
  }
  const result = await getPeopleSuggestions(topics)
  return result.ok ? { ok: true, data: { step, people: result.data } } : failed
}
