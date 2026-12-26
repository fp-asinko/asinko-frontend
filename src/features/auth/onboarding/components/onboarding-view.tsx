import { getViewer } from '@/lib/session'
import {
  getGroupSuggestions,
  getOnboardingQuestions,
  getOwnIdentity,
  getPeopleSuggestions,
  getQuizEntryOf,
} from '../lib/onboarding-api'
import { nextStep } from '../lib/onboarding-steps'
import { parseOnboardingParams } from '../schemas/onboarding-params.schema'
import { GroupsStep } from './groups-step'
import { OnboardingFrame } from './onboarding-frame'
import { PageQuestionsStep } from './page-questions-step'
import { PeopleStep } from './people-step'

/**
 * The onboarding's page (specs/onboarding R3-1): the fallback of the modal, without the dark
 * panel. Reads the step from the URL and asks its data and the identity, which orders the steps,
 * on the server (design § 4).
 */
export async function OnboardingView({
  query,
  next,
}: {
  query: Record<string, string | string[] | undefined>
  next: string
}) {
  const { step } = parseOnboardingParams(query)
  const viewer = await getViewer()
  // The page only renders with an account (the route redirects first): with your name's order.
  const identity = viewer ? await getOwnIdentity(viewer.id) : 'REAL'
  const following = nextStep(step, identity)

  return (
    <OnboardingFrame step={step} identity={identity} next={next}>
      {step === 'questions' ? (
        <PageQuestionsStep
          questions={await getOnboardingQuestions()}
          onward={following ?? 'groups'}
          next={next}
          quiz={viewer ? await getQuizEntryOf(viewer.id) : null}
        />
      ) : step === 'groups' ? (
        <GroupsStep groups={await getGroupSuggestions()} onward={following} next={next} />
      ) : (
        <PeopleStep
          people={await getPeopleSuggestions()}
          identity={identity}
          onward={following}
          next={next}
        />
      )}
    </OnboardingFrame>
  )
}
