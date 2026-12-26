'use server'

import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { restartQuizOf } from '../lib/quiz-api'
import { RESTART_FAILED_KEY, UNAUTHENTICATED_KEY } from '../quiz.constants'

/** "Redo the quiz" (QZ-12): deletes the session's answers. */
export async function restartQuiz(): Promise<ActionResult<null>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: UNAUTHENTICATED_KEY }
  const result = await restartQuizOf(viewer.id)
  if (result.ok) return { ok: true, data: null }
  return { ok: false, error: result.status === 401 ? UNAUTHENTICATED_KEY : RESTART_FAILED_KEY }
}
