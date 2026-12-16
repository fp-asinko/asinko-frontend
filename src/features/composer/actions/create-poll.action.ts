'use server'

import { z } from 'zod'
import { getViewer } from '@/lib/session'
import type { ActionResult } from '@/lib/result'
import { createPollAs } from '../lib/composer-api'
import { createPollSchema } from '../schemas/create-poll.schema'

const DAY_MS = 24 * 60 * 60 * 1000

/** Backend codes with a message of their own; the rest say what the API client says. */
const ERRORS: Record<string, string> = {
  PERSONAL_CHANNEL_OWNER_ONLY: 'composer.errors.ownProfileOnly',
  INVALID_COMMUNITY: 'composer.errors.invalidCommunity',
  VALIDATION_ERROR: 'composer.errors.invalid',
  INVALID: 'composer.errors.invalid',
}

/**
 * Publishes a poll (specs/poll-create PL-08 to PL-10). A public endpoint: validates with the
 * editor's schema, checks the session itself and takes the userId from it, never from the form.
 * When it closes is counted from now on the server's clock (PL-06). Answers the new poll's id, for
 * its page (PL-11).
 */
export async function createPoll(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = createPollSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      error: 'composer.errors.invalid',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    }
  }

  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }

  const result = await createPollAs(
    viewer.id,
    parsed.data,
    // Whole days from now: a 7-day poll closes at this same time next week.
    new Date(Date.now() + parsed.data.durationDays * DAY_MS),
  )
  if (result.ok) return result
  return { ok: false, error: ERRORS[result.code] ?? result.errorKey }
}
