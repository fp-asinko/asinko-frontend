'use server'

import { readSession } from '@/lib/auth/session'
import { getSignupPrefillOf } from '../onboarding/lib/onboarding-api'
import type { SignupPrefill } from '../onboarding/onboarding.types'

/**
 * What the provider gave at sign-up, for "Complete your profile" (specs/onboarding R3-2, OB3-01).
 * Asked while the account has no profile yet, so the session is read here (getViewer needs a
 * username). Only for the session's own account; null without one, with a profile already, or
 * when it cannot be had: the form starts empty.
 */
export async function getSignupPrefill(): Promise<SignupPrefill | null> {
  const session = await readSession()
  if (!session || session.username) return null
  return getSignupPrefillOf(session.userId)
}
