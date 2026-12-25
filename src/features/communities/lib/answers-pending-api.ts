import 'server-only'
import { z } from 'zod'
import { apiRequest } from '@/lib/api'
import { userSchema } from '@/lib/api/contract'

// Only the field this asks about: the rest of the User may change without breaking it.
const answeredSchema = userSchema.pick({ onboardingAnsweredAt: true })

const idSchema = z.uuid()

/**
 * Whether "Answer 3 questions" goes in "Complete your profile" (specs/onboarding OB3-19, R3-7):
 * only when the backend says the account has no saved answers (`onboardingAnsweredAt: null`, P-074).
 * Without the field (a backend without P-074), or if the request fails, false: offering it without
 * knowing would bother whoever already answered (D3-04).
 */
export async function hasPendingAnswers(userId: string): Promise<boolean> {
  if (!idSchema.safeParse(userId).success) return false
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/users/:userId',
    params: { userId },
    schema: answeredSchema,
  })
  return result.ok && result.data.onboardingAnsweredAt === null
}
