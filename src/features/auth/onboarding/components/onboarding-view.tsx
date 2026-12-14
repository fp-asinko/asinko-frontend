import { getGroupSuggestions, getPeopleSuggestions, getTopics } from '../lib/onboarding-api'
import { parseOnboardingParams } from '../schemas/onboarding-params.schema'
import { GroupsStep } from './groups-step'
import { InterestsStep } from './interests-step'
import { PeopleStep } from './people-step'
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
      {step === 'interests' ? (
        <InterestsStep topics={await getTopics()} picked={topics} next={next} />
      ) : step === 'groups' ? (
        <GroupsStep groups={await getGroupSuggestions(topics)} topics={topics} next={next} />
      ) : (
        <PeopleStep people={await getPeopleSuggestions(topics)} next={next} />
      )}
    </OnboardingFrame>
  )
}
