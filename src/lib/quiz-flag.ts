import 'server-only'
import { env } from '@/env'

// The investor quiz's flag (specs/investor-quiz § 3, Q5). Off, the page is a 404 and no entry
// (the onboarding's hint, "Complete your profile") points to it.

/** Without a value: on in development and preview, off in production. */
export function quizEnabledFor(appEnv: string, value: 'true' | 'false' | undefined): boolean {
  if (value !== undefined) return value === 'true'
  return appEnv !== 'production'
}

export function isQuizEnabled(): boolean {
  return quizEnabledFor(env.APP_ENV, env.QUIZ_ENABLED)
}
