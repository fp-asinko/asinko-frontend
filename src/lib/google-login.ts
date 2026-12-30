import { clientEnv } from '@/env.client'

/**
 * Whether "Continue with Google" shows (specs/launch-0104 LA-50, design.md § 4): on unless
 * NEXT_PUBLIC_GOOGLE_LOGIN is `off`. Light, from env.client: the button lives in Client Components.
 */
export function googleLoginEnabled(value: string | undefined = clientEnv.NEXT_PUBLIC_GOOGLE_LOGIN) {
  return value !== 'off'
}
