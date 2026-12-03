'use server'

import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { markAllReadAs } from '../lib/notifications-api'

/** "Mark all as read" (NC-14). The panel asks again each time it opens: nothing to revalidate. */
export async function markAllRead(): Promise<ActionResult<null>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await markAllReadAs(viewer.id)
  return result.ok ? { ok: true, data: null } : { ok: false, error: result.errorKey }
}
