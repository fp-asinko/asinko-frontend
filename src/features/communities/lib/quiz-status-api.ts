import 'server-only'
import { z } from 'zod'
import { apiRequest } from '@/lib/api'
import { isQuizEnabled } from '@/lib/quiz-flag'

// Only what the step asks about: the rest of the progress may change without breaking it. The quiz
// feature reads the same route; features do not import each other (specs/investor-quiz § 5).
const statusSchema = z.object({
  answered: z.number().int().min(0),
  total: z.number().int().min(0),
  result: z.unknown().nullish(),
})

const idSchema = z.uuid()

export type QuizStatus = { answered: number; total: number; finished: boolean }

/**
 * Where the investor quiz stands, for "Complete your profile" (specs/investor-quiz QZ-15): null
 * with the flag off (QZ-16), for another id, or when it fails. Nothing is offered that could not be
 * checked.
 */
export async function getQuizStatus(userId: string): Promise<QuizStatus | null> {
  if (!isQuizEnabled() || !idSchema.safeParse(userId).success) return null
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/users/:userId/quiz',
    params: { userId },
    schema: statusSchema,
  })
  if (!result.ok || result.data.total === 0) return null
  const { answered, total } = result.data
  return { answered, total, finished: result.data.result != null }
}
