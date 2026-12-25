'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { saveOnboardingAnswersAs } from '../lib/onboarding-api'
import { INVALID_ANSWER_KEY, MAX_ANSWERS } from '../onboarding.constants'

const answersInputSchema = z.object({
  answers: z
    .array(z.object({ questionId: z.uuid(), optionId: z.uuid() }))
    .min(1)
    .max(MAX_ANSWERS),
})

/**
 * "See my hint" (specs/onboarding R3-3): saves the answers, replacing the saved ones. A public
 * endpoint: the input is checked with zod and the userId is the session's, never one sent. A
 * refused answer (`422 INVALID_ANSWER` with its `index`) comes back under its question's id.
 */
export async function saveOnboardingAnswers(raw: unknown): Promise<ActionResult<null>> {
  const parsed = answersInputSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }

  const { answers } = parsed.data
  const result = await saveOnboardingAnswersAs(viewer.id, answers)
  if (result.ok) return { ok: true, data: null }
  const refused = result.code === 'INVALID_ANSWER' ? answers[result.index ?? -1] : undefined
  if (refused) {
    return {
      ok: false,
      error: INVALID_ANSWER_KEY,
      fieldErrors: { [refused.questionId]: [INVALID_ANSWER_KEY] },
    }
  }
  return { ok: false, error: result.errorKey }
}
