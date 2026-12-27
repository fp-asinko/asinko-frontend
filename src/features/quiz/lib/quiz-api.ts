import 'server-only'
import { getLocale } from 'next-intl/server'
import { cache } from 'react'
import { z } from 'zod'
import {
  apiRequest,
  invalidInput,
  keepValidItems,
  noContentSchema,
  type ApiResult,
} from '@/lib/api'
import {
  quizContentSchema,
  quizDimensionSchema,
  quizProgressSchema,
  quizQuestionSchema,
  quizStatsSchema,
  type RawQuizProgress,
  type RawQuizQuestion,
} from '@/lib/api/contract'
import { allowedImageUrl } from '@/lib/images'
import { reportError } from '@/lib/observability/report-error'
import type { QuizContent, QuizProgress, QuizQuestion, QuizStats } from '../quiz.types'

// The investor quiz against the backend (specs/investor-quiz § 2, E01 § El cuestionario). The
// content is the backend's in the page's language; the userId is always the session's.

const CONTENT = 'GET /api/v1/quiz'

export function toQuizQuestion(raw: RawQuizQuestion): QuizQuestion {
  return {
    id: raw.id,
    dimension: raw.dimension,
    text: raw.text,
    options: raw.options.map(({ id, text }) => ({ id, text })),
  }
}

/**
 * The content, the questions in order of `position`; a malformed item is dropped and reported. Once
 * per request (`cache`): the page and its right column ask for it.
 */
export const getQuizContent = cache(async function getQuizContent(): Promise<
  ApiResult<QuizContent>
> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/quiz',
    query: { locale: await getLocale() },
    schema: quizContentSchema,
  })
  if (!result.ok) return result
  const questions = keepValidItems(result.data.questions, quizQuestionSchema, CONTENT)
    .sort((a, b) => a.position - b.position)
    .map(toQuizQuestion)
  const dimensions = keepValidItems(result.data.dimensions, quizDimensionSchema, CONTENT).map(
    ({ slug, name, leftLabel, rightLabel }) => ({ slug, name, leftLabel, rightLabel }),
  )
  // How many investors, never who: the page goes to the browser, and the preview names no one (QZ-09).
  const investorCount = result.data.investors.length
  return { ok: true, data: { dimensions, questions, investorCount } }
})

/**
 * How many finished the quiz and who comes out most (P-075, proposal; QZ-22). A secondary section:
 * the right column leaves its card out when it fails.
 */
export const getQuizStats = cache(async function getQuizStats(): Promise<ApiResult<QuizStats>> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/quiz/stats',
    schema: quizStatsSchema,
  })
  if (!result.ok) return result
  return {
    ok: true,
    data: {
      completed: result.data.completed,
      top: result.data.top.map(({ name, pct }) => ({ name, pct })),
    },
  }
})

/**
 * A photo of the quiz only from the backend's images (security.md § 6): another URL is dropped and
 * reported, never shown. The URL itself never goes to the report.
 */
function photoOf(url: string | null): string | null {
  const allowed = allowedImageUrl(url)
  if (url && !allowed) reportError(new Error('Quiz photo from a host that is not allowed'))
  return allowed
}

export function toQuizProgress(raw: RawQuizProgress): QuizProgress {
  const { preview, result } = raw
  return {
    answered: raw.answered,
    total: raw.total,
    answers: Object.fromEntries(raw.answers.map((each) => [each.questionId, each.optionId])),
    preview: preview
      ? { pct: preview.pct, blurLevel: preview.blurLevel, photoUrl: photoOf(preview.photoUrl) }
      : null,
    result: result
      ? {
          investor: {
            name: result.investor.name,
            description: result.investor.description,
            photoUrl: photoOf(result.investor.photoUrl),
            photoLicense: result.investor.photoLicense?.trim() || null,
          },
          pct: result.pct,
          you: result.you,
          investorProfile: result.investorProfile,
          ranking: result.ranking.slice(0, 5).map(({ slug, name, pct }) => ({ slug, name, pct })),
        }
      : null,
  }
}

const map = (result: ApiResult<RawQuizProgress>): ApiResult<QuizProgress> =>
  result.ok ? { ok: true, data: toQuizProgress(result.data) } : result

/**
 * What the person has answered, the preview and the result: GET /users/{userId}/quiz. Once per
 * request (`cache`): the page and its right column both read it.
 */
export const getQuizProgressOf = cache(async function getQuizProgressOf(
  userId: string,
): Promise<ApiResult<QuizProgress>> {
  return map(
    await apiRequest({
      method: 'GET',
      path: '/api/v1/users/:userId/quiz',
      params: { userId },
      schema: quizProgressSchema,
    }),
  )
})

const answerSchema = z.object({ questionId: z.uuid(), optionId: z.uuid() })

/**
 * Saves one answer (D-04), keeping the rest: PUT /users/{userId}/quiz. The ids are checked as UUIDs
 * before the network. Answers the new progress.
 */
export async function saveQuizAnswerAs(
  userId: string,
  answer: { questionId: string; optionId: string },
): Promise<ApiResult<QuizProgress>> {
  if (!answerSchema.safeParse(answer).success) return invalidInput('PUT /api/v1/users/:userId/quiz')
  return map(
    await apiRequest({
      method: 'PUT',
      path: '/api/v1/users/:userId/quiz',
      params: { userId },
      body: { answers: [{ questionId: answer.questionId, optionId: answer.optionId }] },
      schema: quizProgressSchema,
    }),
  )
}

/** Starts again (QZ-12): DELETE /users/{userId}/quiz. */
export async function restartQuizOf(userId: string): Promise<ApiResult<undefined>> {
  return apiRequest({
    method: 'DELETE',
    path: '/api/v1/users/:userId/quiz',
    params: { userId },
    schema: noContentSchema,
  })
}
