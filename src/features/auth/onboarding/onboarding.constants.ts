// The onboarding (specs/onboarding): its steps after "Complete your profile", and how much each
// one shows. Their order depends on the identity (`stepOrder`, R3-1).

export const ONBOARDING_STEPS = ['questions', 'groups', 'people'] as const

/** The most answers a save takes: the backend has three questions, plus room for branches. */
export const MAX_ANSWERS = 20

/** Groups suggested in step 2 (OB-06) and people in step 3 (OB-09). */
export const GROUP_SUGGESTIONS = 12
export const PEOPLE_SUGGESTIONS = 8

/** The key a refused answer shows under its question (OB3-06). */
export const INVALID_ANSWER_KEY = 'onboarding.questions.errors.invalid'

/** From this many resolved theses, a suggested person shows their accuracy; before, "New" (OB3-15). */
export const MIN_RESOLVED_THESES = 5
