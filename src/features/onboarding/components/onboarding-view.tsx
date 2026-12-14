import { parseOnboardingParams } from '../schemas/onboarding-params.schema'
import { OnboardingFrame } from './onboarding-frame'

/**
 * The onboarding's page (specs/onboarding): reads the step and the topics from the URL and asks
 * that step's data on the server (design § 4).
 */
export async function OnboardingView({
  query,
  next,
}: {
  query: Record<string, string | string[] | undefined>
  next: string
}) {
  const { step, topics } = parseOnboardingParams(query)
  return (
    <OnboardingFrame step={step} topics={topics} next={next}>
      {null}
    </OnboardingFrame>
  )
}
