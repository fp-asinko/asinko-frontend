import 'server-only'
import { apiRequest, paginatedSchema } from '@/lib/api'
import { communitySchema } from '@/lib/api/contract'

/** A group is one of these: neither an asset nor a person (P-051 takes several types). */
const GROUP_TYPES = 'SYSTEM_GEO,SYSTEM_CATEGORY,USER_PUBLIC'

/**
 * How many groups the viewer belongs to, for "Join groups" in "Complete your profile" (specs/onboarding
 * D-06). The first page is enough: the step only asks whether there are three. `null` when it
 * fails, so the step counts as done.
 */
export async function getMyGroupCount(): Promise<number | null> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/communities',
    query: { mine: 'true', type: GROUP_TYPES },
    schema: paginatedSchema(communitySchema),
  })
  return result.ok ? result.data.items.length : null
}
