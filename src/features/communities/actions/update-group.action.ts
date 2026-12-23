'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { communitySlugSchema } from '@/lib/communities/community-slug.schema'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { groupFieldError } from '../lib/group-field-errors'
import { updateGroupAs } from '../lib/update-group'
import { editGroupChangesSchema } from '../schemas/create-group.schema'

/**
 * Saves what changed in a group (specs/community-edit CE-03, CE-06). A public endpoint: checks the
 * session, the group's slug and the changes with the form's schema, and takes the userId from the
 * session. Whether the viewer moderates it is the backend's to say. Refreshes the layout: the name
 * may be in the left column.
 */
export async function updateGroup(slug: unknown, raw: unknown): Promise<ActionResult<null>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }

  // A group that exists: its slug may follow the rule before CamelCase (BA-06).
  const group = communitySlugSchema.safeParse(slug)
  const parsed = editGroupChangesSchema.safeParse(raw)
  if (!group.success || !parsed.success) {
    return {
      ok: false,
      error: 'createGroup.errors.invalid',
      fieldErrors: parsed.success ? undefined : z.flattenError(parsed.error).fieldErrors,
    }
  }

  const result = await updateGroupAs(viewer.id, group.data, parsed.data)
  if (result.ok) {
    revalidatePath('/', 'layout')
    return result
  }
  if (result.code === 'NOT_MODERATOR') {
    return { ok: false, error: 'communities.editGroup.errors.notModerator' }
  }
  // A field the backend refused (P-048), under it (CE-06).
  const refused = groupFieldError(result)
  return refused ? { ok: false, ...refused } : { ok: false, error: result.errorKey }
}
