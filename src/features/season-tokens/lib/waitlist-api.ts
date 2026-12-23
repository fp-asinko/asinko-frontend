import 'server-only'
import { apiRequest, type ApiResult } from '@/lib/api'
import { waitlistStatusSchema } from '@/lib/api/contract'
import { getViewer } from '@/lib/session'
import type { WaitlistStatus } from '../season-tokens.types'

// The Season Tokens waitlist (P-070, proposal, specs/season-tokens-banner). The userId always comes
// from the server session (api-integration.md).

const LIST = 'season-tokens'

/**
 * Where the viewer stands with the list, for the Home's banner. A secondary part of the page: a
 * failed read is "open", and the PUT is idempotent (ST-12).
 */
export async function getWaitlistStatus(): Promise<WaitlistStatus> {
  const viewer = await getViewer()
  if (!viewer) return 'guest'
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/waitlists/:name',
    params: { name: LIST },
    query: { userId: viewer.id },
    schema: waitlistStatusSchema,
  })
  return result.ok && result.data.joined ? 'joined' : 'open'
}

/** Puts the user on the list (ST-09). */
export async function joinWaitlistAs(userId: string): Promise<ApiResult<{ joined: true }>> {
  const result = await apiRequest({
    method: 'PUT',
    path: '/api/v1/waitlists/:name',
    params: { name: LIST },
    body: { userId },
    schema: waitlistStatusSchema,
  })
  return result.ok ? { ok: true, data: { joined: true } } : result
}
