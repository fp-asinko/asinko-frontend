import 'server-only'
import { env } from '@/env'
import { readSession } from './session'
import { supabaseAuth } from './supabase'
import { MOCK_DEMO_EMAIL } from '@/mocks/auth'

/**
 * The account's email (specs/profile-menu PM-09): not in the session cookie, so Supabase is asked
 * with its access token, from the server. null when it cannot be known (Supabase down, no
 * session). With every route mocked there is no session: the demo user's.
 */
export async function getAccountEmail(): Promise<string | null> {
  const session = await readSession()
  if (!session) return env.API_MOCKS === 'all' ? MOCK_DEMO_EMAIL : null
  if (!supabaseAuth) return null
  return supabaseAuth.email(session.accessToken)
}
