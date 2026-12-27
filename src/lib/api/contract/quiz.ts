import { z } from 'zod'

// The investor quiz (E01; backend answer of 2026-12-23 § 5.6, specs/investor-quiz § 2). Raw backend
// shapes. The content (questions, options, investors) is the backend's: `dev` has examples.

/** A dimension of the quiz, with the two ends of its scale. */
export const quizDimensionSchema = z.object({
  slug: z.string(),
  name: z.string(),
  leftLabel: z.string(),
  rightLabel: z.string(),
})

/**
 * A question, without what each option is worth. `kind` is read as text: the screen is the same for
 * every kind (a list of options), and a new one in the final content does not break the page.
 */
export const quizQuestionSchema = z.object({
  id: z.uuid(),
  position: z.number().int(),
  dimension: z.string(),
  kind: z.string(),
  text: z.string(),
  options: z.array(z.object({ id: z.uuid(), text: z.string() })).min(2),
})

export type RawQuizQuestion = z.infer<typeof quizQuestionSchema>
export type RawQuizDimension = z.infer<typeof quizDimensionSchema>

/** An investor of the content, without profile or photo (only the result brings those). */
export const quizInvestorSchema = z.object({
  slug: z.string(),
  name: z.string(),
  description: z.string(),
})

/**
 * GET /api/v1/quiz?locale= (public). The lists stay unknown: a malformed item is dropped with
 * `keepValidItems` and reported, not the whole quiz.
 */
export const quizContentSchema = z.object({
  dimensions: z.array(z.unknown()),
  questions: z.array(z.unknown()),
  investors: z.array(z.unknown()),
})

/** From the 5th answer until the last: how close, and the photo blurred (`blurLevel` 0 = most). */
export const quizPreviewSchema = z.object({
  pct: z.number(),
  blurLevel: z.number().int().min(0).max(3),
  photoUrl: z.string().nullable(),
})

/** With every question answered. `you` and `investorProfile`: 0..100 per dimension slug. */
export const quizResultSchema = z.object({
  investor: z.object({
    slug: z.string(),
    name: z.string(),
    description: z.string(),
    photoUrl: z.string().nullable(),
    photoLicense: z.string().nullable(),
  }),
  pct: z.number(),
  you: z.record(z.string(), z.number()),
  investorProfile: z.record(z.string(), z.number()),
  ranking: z.array(z.object({ slug: z.string(), name: z.string(), pct: z.number() })),
  completedAt: z.iso.datetime(),
})

/**
 * GET /api/v1/users/{userId}/quiz, and the answer of its PUT (adds or changes answers, keeps the
 * rest). `preview` and `result` may be missing or null. DELETE starts again (204).
 */
export const quizProgressSchema = z.object({
  answered: z.number().int().min(0),
  total: z.number().int().min(0),
  answers: z.array(z.object({ questionId: z.string(), optionId: z.string() })),
  preview: quizPreviewSchema.nullish(),
  result: quizResultSchema.nullish(),
})

export type RawQuizProgress = z.infer<typeof quizProgressSchema>
export type RawQuizResult = z.infer<typeof quizResultSchema>

/**
 * P-075 (proposal, specs/investor-quiz QZ-22): GET /api/v1/quiz/stats, public. How many finished
 * the quiz and the investors that come out most, each with its share of the results (0..100).
 */
export const quizStatsSchema = z.object({
  completed: z.number().int().min(0),
  top: z.array(z.object({ slug: z.string(), name: z.string(), pct: z.number() })),
})
