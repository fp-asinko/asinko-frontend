'use server'

import * as Sentry from '@sentry/nextjs'
import { z } from 'zod'
import { routing } from '@/i18n/routing'
import { readSession } from '@/lib/auth/session'
import { supabaseAuth } from '@/lib/auth/supabase'
import type { ActionResult } from '@/lib/result'
import { UNAVAILABLE } from './auth-results'

const localeSchema = z.enum(routing.locales)

/**
 * The language of the account's emails, when it changes the site's (specs/launch-0104 LA-56,
 * LA-58, design.md § 5). A public endpoint: validates the language and needs the session; without
 * one, nothing to save. Called without waiting: a failure never stops the change, and is reported
 * without the email or the id.
 */
export async function saveLocale(raw: unknown): Promise<ActionResult<null>> {
  const parsed = localeSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'auth.errors.invalid' }
  const session = await readSession()
  if (!session) return { ok: true, data: null }
  if (!supabaseAuth) return UNAVAILABLE

  const saved = await supabaseAuth.updateLocale(session.accessToken, parsed.data)
  if (saved.ok) return { ok: true, data: null }
  Sentry.captureMessage('Auth: the account language was not saved', {
    level: 'warning',
    tags: { reason: saved.reason, from: 'menu' },
  })
  return UNAVAILABLE
}
