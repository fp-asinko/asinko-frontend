import { z } from 'zod'
import { ONBOARDING_STEPS } from '../onboarding.constants'

const one = (value: unknown) => (Array.isArray(value) ? value[0] : value)

/**
 * The onboarding's URL (design § 1): `step` is user input (security.md § 5), and an unknown one
 * is the first. Revision 3 has no topics in the URL: the backend uses the saved answers (R3-4).
 */
export const onboardingParamsSchema = z.object({
  step: z.preprocess(one, z.enum(ONBOARDING_STEPS).catch('questions')),
})

export type OnboardingParams = z.infer<typeof onboardingParamsSchema>

export function parseOnboardingParams(query: Record<string, unknown>): OnboardingParams {
  return onboardingParamsSchema.parse({ step: query.step })
}
