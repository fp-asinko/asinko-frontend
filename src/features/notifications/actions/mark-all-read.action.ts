'use server'

import { revalidatePath } from 'next/cache'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { markAllReadAs } from '../lib/notifications-api'

/** "Mark all as read" (NC-14). The visited pages are rendered again: their rows were unread. */
export async function markAllRead(): Promise<ActionResult<null>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await markAllReadAs(viewer.id)
  if (!result.ok) return { ok: false, error: result.errorKey }
  revalidatePath('/[locale]/notifications', 'page')
  return { ok: true, data: null }
}
