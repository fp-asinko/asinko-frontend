// Domain types of the onboarding (specs/onboarding). The UI only knows these, never the raw
// contract shapes.

import type { ONBOARDING_STEPS } from './onboarding.constants'

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number]

/** A topic to pick in step 1 (GET /interests). */
export type Topic = {
  slug: string
  /** The backend's name, in Spanish: shown only when `messages/` has no translation (Q4). */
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
}

/** A step's data, or a failure the step shows as its own empty state (design § 4). */
export type Loaded<T> = { ok: true; data: T } | { ok: false }

/** A step's data for the modal (specs/onboarding R2-3): what `loadOnboardingStep` answers. */
export type OnboardingStepData =
  | { step: 'interests'; topics: Topic[] }
  | { step: 'groups'; groups: GroupSuggestion[] }
  | { step: 'people'; people: PersonSuggestion[] }
