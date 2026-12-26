// Domain types of the onboarding (specs/onboarding). The UI only knows these, never the raw
// contract shapes.

import type { ONBOARDING_STEPS } from './onboarding.constants'

/** The steps after "Complete your profile" (R3-1): their order depends on the identity. */
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number]

/** A group's topic (R3-4): what makes your interests. */
export type Topic = {
  slug: string
  /** The backend's name, in the page's language (P-065). */
  name: string
}

/** A group suggested in step 2. */
export type GroupSuggestion = {
  /** How it is mentioned: #macro, or $BTC for an asset's community. */
  handle: string
  slug: string
  /** Its page: /hub/{slug} or /asset/{SYMBOL}. */
  path: string
  name: string
  description: string | null
  memberCount: number
  avatarUrl: string | null
  /** Picks its identity color (design-system.md): the slug, never the name. */
  colorKey: string
  /** Revision 3 (R3-4): suggested by the saved answers ("For you"), or popular. */
  match: boolean
  topics: Topic[]
  topPost: FeedTeaser | null
}

/** A person suggested in step 3. */
export type PersonSuggestion = {
  id: string
  username: string
  /** How it is mentioned: @maria */
  handle: string
  /** Their profile: /user/{username} */
  path: string
  displayName: string | null
  headline: string | null
  avatarUrl: string | null
  accuracyRate: number | null
  /** Their personal channel: following them is joining it, as everywhere on the site. */
  channelSlug: string
  /** Revision 3 (R3-5). Null when an older backend does not send it. */
  identity: Identity | null
  /** "Verified with LinkedIn". */
  verified: boolean
  resolvedTheses: number
  /** The slugs of the groups they post in most, up to 3. */
  communities: string[]
  latestPost: FeedTeaser | null
}

/** A step's data, or a failure the step shows as its own empty state (design § 4). */
export type Loaded<T> = { ok: true; data: T } | { ok: false }

/**
 * A step's data for the modal (specs/onboarding R2-3): what `loadOnboardingStep` answers, with the
 * identity that orders the steps (R3-1).
 */
/**
 * The investor quiz's entry in the hint (specs/investor-quiz QZ-14): its total of questions, from
 * the backend. Null with the flag off, or when the progress did not load: the hint as before.
 */
export type QuizEntry = { total: number }

export type OnboardingStepData = (
  | { step: 'questions'; questions: OnboardingQuestion[]; quiz: QuizEntry | null }
  | { step: 'groups'; groups: GroupSuggestion[] }
  | { step: 'people'; people: PersonSuggestion[] }
) & { identity: Identity }

// Revision 3 (specs/onboarding R3-1 to R3-6).

/** How the person shows: with their name or with an alias (backend answer 2026-12-23 § 5.2). */
export type Identity = 'REAL' | 'ALIAS'

/** A question of the onboarding (R3-3), in the page's language. */
export type OnboardingQuestion = {
  id: string
  text: string
  /** Shown only when the answer to `questionId` is one of `optionIds`. */
  showIf: { questionId: string; optionIds: string[] } | null
  options: { id: string; text: string }[]
}

/** The chosen option of each answered question, by question id. */
export type QuestionAnswers = Readonly<Record<string, string>>

/** A post for "Your feed, a preview" (R3-6): a group's `topPost` or a person's `latestPost`. */
export type FeedTeaser = {
  id: string
  title: string | null
  /** #macro, or $BTC for an asset's community. */
  communityHandle: string | null
  authorHandle: string | null
  createdAt: string | null
} & (
  | { type: 'POST'; score: number | null; commentCount: number | null }
  | { type: 'THESIS'; conviction: number | null; deadline: string | null }
  | { type: 'POLL'; voteCount: number | null }
)

/** What the provider gave at sign-up (R3-2), to fill "Complete your profile". */
export type SignupPrefill = {
  name: string | null
  /** Already in our storage: shown as chosen, sent in POST /users. */
  avatarUrl: string | null
  username: string | null
  identity: Identity | null
  isPublic: boolean | null
}
