// How long the investor quiz takes (specs/investor-quiz QZ-03, QZ-14): its cover, the onboarding's
// hint and "Complete your profile" say it with the backend's total. Nothing counts with 50.

/** Seconds per question: 50 questions are 10 minutes. */
export const SECONDS_PER_QUESTION = 12

/** "About N minutes" for `total` questions, rounded up; at least 1. */
export function quizMinutes(total: number): number {
  return Math.max(1, Math.ceil((total * SECONDS_PER_QUESTION) / 60))
}
