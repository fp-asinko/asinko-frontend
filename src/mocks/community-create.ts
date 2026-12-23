import type { RawCommunity } from '@/lib/api/contract'
import { COMMUNITIES, communityBySlug } from './fixtures/communities'
import type { MockResponse } from './types'

// Create a group and change its images (E02, specs/community-create): as the backend, in this
// process's memory. The new group joins COMMUNITIES, so its page, "mine" and the moderators' checks
// (its images, its widgets) find it, until the server restarts.

/**
 * The backend's rules for a new slug (backend 2026-12-23): CamelCase (P-068), or the one before
 * (P-048: lower case and digits, single hyphens between them), until the front tells it the form
 * changed. 3 to 30. Groups that already exist keep theirs.
 */
const SLUG = /^(?=.{3,30}$)(?:[A-Za-z][A-Za-z0-9]*|[a-z0-9]+(?:-[a-z0-9]+)*)$/

const error = (status: number, code: string): MockResponse => ({
  status,
  body: { error: { code, message: 'mock' } },
})

const fieldError = (field: string): MockResponse => ({
  status: 422,
  body: { error: { code: 'VALIDATION_ERROR', message: 'mock', field } },
})

const slugError = { error: { code: 'INVALID_SLUG', message: 'mock', field: 'slug' } }

const optional = (value: unknown) => (typeof value === 'string' ? value : null)

/** POST /communities { userId, slug, name, description?, rules?, mainUrl?, avatarUrl?, bannerUrl? } */
export function createCommunity(body: unknown, caller: string): MockResponse {
  const input = (body ?? {}) as Record<string, unknown>
  if (input.userId !== caller) return error(403, 'USER_MISMATCH')
  if (typeof input.slug !== 'string' || !input.slug) return error(400, 'BAD_REQUEST')
  if (typeof input.name !== 'string' || !input.name) return error(400, 'BAD_REQUEST')
  if (!SLUG.test(input.slug)) return { ...fieldError('slug'), body: slugError }
  // P-048: each text within its limit, the name trimmed and of 3 at least; else its field.
  const name = input.name.trim()
  if (name.length < 3 || name.length > EDITABLE.name) return fieldError('name')
  for (const key of ['description', 'rules', 'mainUrl'] as const) {
    const value = input[key]
    if (value === undefined || value === null) continue
    if (typeof value !== 'string' || value.length > EDITABLE[key]) return fieldError(key)
  }
  // Taken, as the backend's: any community with that slug in any case, an asset's included.
  if (communityBySlug(input.slug)) return error(409, 'SLUG_TAKEN')

  const created: RawCommunity = {
    id: crypto.randomUUID(),
    slug: input.slug,
    slugChangedAt: null,
    name,
    description: optional(input.description),
    avatarUrl: optional(input.avatarUrl),
    bannerUrl: optional(input.bannerUrl),
    type: 'USER_PUBLIC',
    assetId: null,
    // "" removes it, as null (P-048).
    mainUrl: optional(input.mainUrl) || null,
    rules: optional(input.rules),
    memberCount: 1,
    createdByProfileId: caller,
    createdAt: new Date().toISOString(),
    // Who creates it is its principal moderator and first member.
    viewerMembership: 'PRINCIPAL_MODERATOR',
    viewerIsFavorite: false,
    tags: [],
  }
  COMMUNITIES.push(created)
  return { status: 201, body: created }
}

/**
 * What a moderator edits (E02) and its length (P-048); null removes it. The name is required:
 * never null nor empty. The slug is left out (specs/community-edit Q2): ignored.
 */
const EDITABLE = {
  name: 50,
  description: 500,
  rules: 2000,
  mainUrl: 300,
  avatarUrl: Infinity,
  bannerUrl: Infinity,
} as const

/** PATCH /communities/{slug} { userId, name?, description?, rules?, mainUrl?, avatarUrl?, bannerUrl? } */
export function updateCommunity(slug: string, body: unknown, caller: string): MockResponse {
  const community = communityBySlug(slug)
  if (!community) return error(404, 'NOT_FOUND')
  const input = (body ?? {}) as Record<string, unknown>
  if (input.userId !== caller) return error(403, 'USER_MISMATCH')
  const role = community.viewerMembership
  if (role !== 'MODERATOR' && role !== 'PRINCIPAL_MODERATOR') return error(403, 'NOT_MODERATOR')
  // Checked whole before anything changes: a refusal leaves the group as it was.
  const keys = (Object.keys(EDITABLE) as (keyof typeof EDITABLE)[]).filter((key) => key in input)
  for (const key of keys) {
    const value = input[key]
    if (key === 'name' && (typeof value !== 'string' || !value.trim())) return fieldError(key)
    if (value !== null && typeof value !== 'string') return fieldError(key)
    if (typeof value === 'string' && value.length > EDITABLE[key]) return fieldError(key)
  }
  for (const key of keys) {
    const value = input[key] as string | null
    if (key === 'name') community.name = value as string
    else community[key] = value
  }
  return { status: 200, body: community }
}
