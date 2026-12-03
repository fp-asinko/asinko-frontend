'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { markReadAs } from '../lib/notifications-api'

/**
 * Marks one as read when it is opened (NC-12). Nothing to revalidate: the row and the bell already
 * show it, and the page it opens must not wait for another render.
 */
export async function markRead(raw: unknown): Promise<ActionResult<null>> {
  const id = z.uuid().safeParse(raw)
  if (!id.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await markReadAs(viewer.id, id.data)
  return result.ok ? { ok: true, data: null } : { ok: false, error: result.errorKey }
}
