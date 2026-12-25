import type { RawProfile } from '@/lib/api/contract'
import { DEMO_USER } from './demo-user'
import { PROFILES } from './fixtures/users'
import type { MockResponse } from './types'

// Editing your own profile (E01, specs/profile-edit, specs/profile-presentation and
// specs/profile-showcase), for the demo viewer. Validates as the backend does (and as P-019, P-020,
// P-024 and P-026 propose); what is saved lives in this process's memory, so an e2e can save it
// and see it.

const BIO_MAX = 2000
const OPEN_TO = ['QUESTIONS', 'COLLABORATIONS', 'MENTORING', 'AMAS', 'COMMISSIONED_ANALYSIS']
const DISPLAY_NAME_MAX = 50
const HEADLINE_MAX = 100
const CITY_MAX = 60
const LINKS_MAX = 5

/**
 * What the backend cannot take yet: "open to" (P-026). A PATCH with it goes to the mock (`when`),
 * whole: with API_MOCKS=missing, what goes with it is saved only in the mock. The headline, city,
 * links, banner and the long About are the backend's since 2026-10-20 (specs/backend-answer-1020).
 */
export const PROPOSED_USER_FIELDS = ['openTo'] as const

export function isProposedUserChange(body: unknown) {
  if (typeof body !== 'object' || body === null) return false
  return PROPOSED_USER_FIELDS.some((field) => field in body)
}

/**
 * The name each account saved (backend answer 2026-12-23 § 5.2): with ALIAS, `displayName` goes
 * null everywhere and only the owner sees it, as `savedDisplayName`. Without an entry, the
 * profile's own `displayName`.
 */
const SAVED_NAMES = new Map<string, string | null>()

export function saveMockDisplayName(userId: string, name: string | null) {
  SAVED_NAMES.set(userId, name)
}

export function savedDisplayNameOf(profile: RawProfile): string | null {
  return SAVED_NAMES.has(profile.id)
    ? (SAVED_NAMES.get(profile.id) ?? null)
    : (profile.displayName ?? null)
}

const IDENTITIES = ['REAL', 'ALIAS']

const isHttpUrl = (value: unknown) => {
  if (typeof value !== 'string') return false
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}
const isText = (value: unknown) =>
  value === undefined || value === null || typeof value === 'string'
const tooLong = (value: unknown, max: number) => typeof value === 'string' && value.length > max
const error = (status: number, code: string): MockResponse => ({
  status,
  body: { error: { code, message: 'mock' } },
})

export function updateUser(
  userId: string,
  body: unknown,
  caller: string = DEMO_USER.id,
): MockResponse {
  const input = (body ?? {}) as Record<string, unknown>
  // The backend compares the path's userId with the session's (self only).
  if (userId !== caller) return error(403, 'USER_MISMATCH')
  if (input.bio !== undefined && typeof input.bio !== 'string') {
    return error(422, 'VALIDATION_ERROR')
  }
  const texts = ['displayName', 'avatarUrl', 'countryCode', 'headline', 'city', 'bannerUrl']
  if (!texts.every((field) => isText(input[field]))) return error(422, 'VALIDATION_ERROR')
  if (tooLong(input.bio, BIO_MAX)) return error(422, 'BIO_TOO_LONG')
  if (tooLong(input.displayName, DISPLAY_NAME_MAX)) return error(422, 'DISPLAY_NAME_TOO_LONG')
  if (tooLong(input.headline, HEADLINE_MAX)) return error(422, 'HEADLINE_TOO_LONG')
  if (tooLong(input.city, CITY_MAX)) return error(422, 'CITY_TOO_LONG')
  if (typeof input.countryCode === 'string' && !/^[A-Z]{2}$/.test(input.countryCode)) {
    return error(422, 'VALIDATION_ERROR')
  }
  if (input.openTo !== undefined) {
    const values = input.openTo
    if (
      !Array.isArray(values) ||
      !values.every((each) => OPEN_TO.includes(each)) ||
      new Set(values).size !== values.length
    ) {
      return error(422, 'INVALID_OPEN_TO')
    }
  }
  if (input.links !== undefined) {
    if (!Array.isArray(input.links)) return error(422, 'VALIDATION_ERROR')
    if (input.links.length > LINKS_MAX) return error(422, 'TOO_MANY_LINKS')
    if (!input.links.every(isHttpUrl)) return error(422, 'INVALID_LINK')
  }
  // Revision 3 of the onboarding (§ 5.2): the identity and the private switch (OB3-04b).
  if (input.identity !== undefined && !IDENTITIES.includes(input.identity as string)) {
    return error(422, 'VALIDATION_ERROR')
  }
  if (input.isPublic !== undefined && typeof input.isPublic !== 'boolean') {
    return error(422, 'VALIDATION_ERROR')
  }
  // MVP-152 (specs/onboarding): true marks the onboarding once; false clears it, as the backend.
  if (input.onboardingCompleted !== undefined && typeof input.onboardingCompleted !== 'boolean') {
    return error(422, 'VALIDATION_ERROR')
  }
  const profile = PROFILES.find((each) => each.id === userId) as RawProfile
  if (input.onboardingCompleted === true) {
    profile.onboardingCompletedAt ??= new Date().toISOString()
  } else if (input.onboardingCompleted === false) profile.onboardingCompletedAt = null
  // "" or null removes it, as the backend does with displayName.
  const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : null)
  if (typeof input.bio === 'string') profile.bio = input.bio || null
  const saved = 'displayName' in input ? text(input.displayName) : savedDisplayNameOf(profile)
  saveMockDisplayName(profile.id, saved)
  if (input.identity === 'REAL' || input.identity === 'ALIAS') profile.identity = input.identity
  if (typeof input.isPublic === 'boolean') profile.isPublic = input.isPublic
  // With ALIAS the name is kept, but goes null everywhere.
  profile.displayName = profile.identity === 'ALIAS' ? null : saved
  if ('avatarUrl' in input) profile.avatarUrl = text(input.avatarUrl)
  if ('countryCode' in input) {
    profile.countryCode = text(input.countryCode)
    profile.countrySource = profile.countryCode ? 'MANUAL' : null
  }
  if ('headline' in input) profile.headline = text(input.headline)
  if ('city' in input) profile.city = text(input.city)
  if ('bannerUrl' in input) profile.bannerUrl = text(input.bannerUrl)
  if (Array.isArray(input.links)) profile.links = input.links as string[]
  if (Array.isArray(input.openTo)) profile.openTo = input.openTo as string[]
  // The response is the User, not the extended Profile (E01).
  const { id, username, usernameChangedAt, avatarUrl, bio, countryCode, countrySource } = profile
  const { language, isPublic, status, createdAt, headline, city, links, openTo } = profile
  const onboardingCompletedAt = profile.onboardingCompletedAt ?? null
  const identity = profile.identity ?? 'REAL'
  return {
    status: 200,
    body: {
      id,
      username,
      usernameChangedAt,
      avatarUrl,
      bio,
      countryCode,
      countrySource,
      language,
      isPublic,
      status,
      createdAt,
      headline,
      city,
      links,
      openTo,
      onboardingCompletedAt,
      identity,
      savedDisplayName: savedDisplayNameOf(profile),
      displayName: profile.displayName ?? null,
    },
  }
}
