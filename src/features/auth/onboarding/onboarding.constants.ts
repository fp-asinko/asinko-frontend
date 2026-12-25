// The onboarding (specs/onboarding): its three steps, in order, and how much each one shows.

export const ONBOARDING_STEPS = ['interests', 'groups', 'people'] as const

/** The most answers a save takes: the backend has three questions, plus room for branches. */
export const MAX_ANSWERS = 20

/** Groups suggested in step 2 (OB-06) and people in step 3 (OB-09). */
export const GROUP_SUGGESTIONS = 12
export const PEOPLE_SUGGESTIONS = 8

/** At most this many topics travel in the URL (design § 1). */
export const MAX_TOPICS = 20

/** The key a refused answer shows under its question (OB3-06). */
export const INVALID_ANSWER_KEY = 'onboarding.questions.errors.invalid'

/** From this many resolved theses, a suggested person shows their accuracy; before, "New" (OB3-15). */
export const MIN_RESOLVED_THESES = 5
