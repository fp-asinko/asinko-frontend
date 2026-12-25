'use server'

import { getLocale } from 'next-intl/server'
import { readSession, writeSession } from '@/lib/auth/session'
import { allowedImageUrl } from '@/lib/images'
import type { ActionResult } from '@/lib/result'
import { createProfile as createProfileFor, saveDisplayName } from '../lib/profile-api'
import { profileSchema } from '../schemas/auth.schema'
import { invalidForm, profileFailure } from './auth-results'

/**
 * Chooses the username of a signed-in account without a profile (specs/auth AU-11): after Google
 * for the first time, or when signing up could not create it (AU-09). The user comes from the
 * session's Bearer, never from the form. It does not render the page again: the photo may still
 * follow (setAvatar), and /welcome, rendered again, would redirect before it. The form's caller
 * refreshes when everything is done (design.md § 14). The display name goes in the same request
 * (P-037, backend 2026-11-25); over a profile already made (another tab), on its own.
 */
export async function createProfile(raw: unknown): Promise<ActionResult<{ username: string }>> {
  const parsed = profileSchema.safeParse(raw)
  if (!parsed.success) return invalidForm(parsed.error)
  const session = await readSession()
  if (!session) return { ok: false, error: 'auth.errors.noSession' }
  const { identity, isPrivate } = parsed.data
  // With an alias the name stays in the form, never sent (specs/onboarding OB3-02).
  const displayName = identity === 'ALIAS' ? undefined : parsed.data.displayName
  // The prefill's photo, only from our images' domain (security.md § 6).
  const avatarUrl = allowedImageUrl(parsed.data.avatarUrl ?? null) ?? undefined
  if (!session.username) {
    const result = await createProfileFor(
      parsed.data.username,
      await getLocale(),
      displayName,
      undefined,
      {
        ...(identity ? { identity } : {}),
        ...(isPrivate === undefined ? {} : { isPublic: !isPrivate }),
        ...(avatarUrl ? { avatarUrl } : {}),
      },
    )
    if (!result.ok) return profileFailure(result.reason)
    await writeSession({
      ...session,
      username: result.username,
      suggestion: null,
      nameSuggestion: null,
      photoSuggestion: null,
    })
    return { ok: true, data: { username: result.username } }
  }

  // Already made (a second tab): only the name is left.
  const username = session.username
  if (displayName) {
    const saved = await saveDisplayName(session.userId, displayName)
    if (saved === 'tooLong') return profileFailure('displayNameTooLong')
    if (saved === 'unavailable') return { ok: false, error: 'auth.errors.nameSave' }
  }
  return { ok: true, data: { username } }
}
