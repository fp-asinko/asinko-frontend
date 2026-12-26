'use server'

import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { saveQuizAnswerAs } from '../lib/quiz-api'
import type { QuizProgress } from '../quiz.types'
import { SAVE_FAILED_KEY, UNAUTHENTICATED_KEY } from '../quiz.constants'
import { quizAnswerSchema } from '../schemas/quiz-answer.schema'

/**
 * Saves one answer of the quiz (QZ-06, D-04) and answers the new progress. A public endpoint: the
 * input is checked with zod and the userId is the session's, never one sent.
 */
export async function saveQuizAnswer(raw: unknown): Promise<ActionResult<QuizProgress>> {
  const parsed = quizAnswerSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: UNAUTHENTICATED_KEY }

  const result = await saveQuizAnswerAs(viewer.id, parsed.data)
  if (result.ok) return { ok: true, data: result.data }
  return { ok: false, error: result.status === 401 ? UNAUTHENTICATED_KEY : SAVE_FAILED_KEY }
}
