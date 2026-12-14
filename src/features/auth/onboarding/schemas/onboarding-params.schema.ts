import { z } from 'zod'
import { MAX_TOPICS, ONBOARDING_STEPS } from '../onboarding.constants'

/** A topic's slug, as GET /interests sends them: lower case, digits and dashes. */
const topicSlug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(40)

const one = (value: unknown) => (Array.isArray(value) ? value[0] : value)

/**
 * The onboarding's URL (design § 1): `step` and `topics` are user input (security.md § 5). An
 * unknown step is the first one; the topics accept the comma list the step 1 form builds or its
 * repeated `topics=` fields, drop what is not a slug and the repeated ones, and keep MAX_TOPICS.
 */
export const onboardingParamsSchema = z.object({
  step: z.preprocess(one, z.enum(ONBOARDING_STEPS).catch('interests')),
  topics: z.preprocess(
    (value) =>
      (Array.isArray(value) ? value : [value])
        .filter((each): each is string => typeof each === 'string')
        .flatMap((each) => each.split(','))
        .map((each) => each.trim().toLowerCase()),
    z
      .array(z.string())
      .transform((list) =>
        [...new Set(list.filter((each) => topicSlug.safeParse(each).success))].slice(0, MAX_TOPICS),
      ),
  ),
})

export type OnboardingParams = z.infer<typeof onboardingParamsSchema>

export function parseOnboardingParams(query: Record<string, unknown>): OnboardingParams {
  return onboardingParamsSchema.parse({ step: query.step, topics: query.topics })
}
