import { z } from 'zod'

// The new onboarding (E01; backend answer of 2026-12-23 § 5, specs/onboarding revision 3). Raw
// backend shapes.

/** A topic in the language asked for (`?locale=`): a group's, or the interests of a person. */
export const topicSchema = z.object({ slug: z.string(), name: z.string() })

export type RawTopic = z.infer<typeof topicSchema>

/**
 * A group's latest post (`topPost`) or a person's (`latestPost`), the same shape (§ 5.5): what the
 * onboarding's feed preview shows. `meta` brings only the fields of its `type`. Everything but `id`
 * and `title` is optional: an older backend sent `{ id, title }` alone.
 */
export const feedTeaserSchema = z.object({
  id: z.string(),
  title: z.string().nullable(),
  type: z.enum(['POST', 'THESIS', 'POLL']).optional(),
  community: z.object({ slug: z.string() }).optional(),
  /** `deleted` (P-076, 2026-12-30): a deleted account's teaser names no author. */
  author: z.object({ username: z.string(), deleted: z.boolean().optional() }).optional(),
  createdAt: z.iso.datetime().optional(),
  meta: z
    .object({
      score: z.number().int().optional(),
      commentCount: z.number().int().optional(),
      conviction: z.number().int().min(1).max(4).optional(),
      deadline: z.iso.datetime().optional(),
      voteCount: z.number().int().optional(),
    })
    .optional(),
})

export type RawFeedTeaser = z.infer<typeof feedTeaserSchema>

/**
 * GET /api/v1/onboarding/questions?locale= (§ 5.3): public. A question with `showIf` shows only
 * when the answer to `questionId` is one of `optionIds`.
 */
export const onboardingQuestionSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  text: z.string(),
  showIf: z.object({ questionId: z.uuid(), optionIds: z.array(z.uuid()).min(1) }).nullable(),
  options: z.array(z.object({ id: z.uuid(), slug: z.string(), text: z.string() })).min(2),
})

export const onboardingQuestionsSchema = z.object({ items: z.array(z.unknown()) })

export type RawOnboardingQuestion = z.infer<typeof onboardingQuestionSchema>

/**
 * PUT /api/v1/users/{userId}/onboarding-answers (§ 5.3): replaces the saved answers. The topics
 * they point to are the backend's business (the suggestions use them); the hint never names anyone.
 * `422 INVALID_ANSWER` with `index`: the answer that failed.
 */
export const onboardingAnswersResponseSchema = z.object({ suggestedTopics: z.array(z.string()) })

/** GET /api/v1/users/{userId}/signup-prefill (§ 5.2): what the provider brought, for one's own. */
export const signupPrefillSchema = z.object({
  provider: z.enum(['EMAIL', 'GOOGLE', 'APPLE', 'LINKEDIN']),
  name: z.string().nullable(),
  /** Already copied to our storage (Google and LinkedIn), clean, 400×400. */
  avatarUrl: z.string().nullable(),
  /** Free when asked. */
  usernameSuggestion: z.string().nullable(),
  /** GOOGLE and APPLE: ALIAS; LINKEDIN: REAL; EMAIL: null. */
  identitySuggestion: z.enum(['REAL', 'ALIAS']).nullable(),
  /** APPLE: false; the rest: true; EMAIL: null. */
  isPublicSuggestion: z.boolean().nullable(),
})

export type RawSignupPrefill = z.infer<typeof signupPrefillSchema>
