// The onboarding (specs/onboarding): its three steps, in order, and how much each one shows.

export const ONBOARDING_STEPS = ['interests', 'groups', 'people'] as const

/** Groups suggested in step 2 (OB-06) and people in step 3 (OB-09). */
export const GROUP_SUGGESTIONS = 12
export const PEOPLE_SUGGESTIONS = 8

/** At most this many topics travel in the URL (design § 1). */
export const MAX_TOPICS = 20
