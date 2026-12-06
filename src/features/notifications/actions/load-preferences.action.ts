'use server'

import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { getPreferences } from '../lib/preferences-api'
import type { Preferences } from '../notifications.types'

/** The viewer's preferences, asked when the panel shows them (specs/notification-settings NS-04). */
export async function loadPreferences(): Promise<ActionResult<Preferences>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await getPreferences(viewer.id)
  return result.ok ? result : { ok: false, error: result.errorKey }
}
