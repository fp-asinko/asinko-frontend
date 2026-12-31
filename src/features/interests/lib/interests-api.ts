import 'server-only'
import { apiRequest, keepValidItems, paginatedSchema } from '@/lib/api'
import {
  assetSchema,
  communitySchema,
  onboardingSuggestionsSchema,
  suggestedCommunitySchema,
  userSummarySchema,
  type RawAsset,
} from '@/lib/api/contract'
import { assetSymbolOf } from '@/lib/communities/paths'
import type { Viewer } from '@/lib/session'
import type { Interests, SectionResult } from '../interests.types'
import {
  SUGGESTION_COUNT,
  favoritesFirst,
  memberAssetCommunities,
  toAssetRow,
  toGroups,
  toPerson,
  toSuggestions,
} from './mappers'

const failed = { ok: false } as const

function section<T>(data: T): SectionResult<T> {
  return { ok: true, data }
}

/** The types of each section (P-051): a group is any community but an asset or a person's. */
const GROUP_TYPES = 'SYSTEM_GEO,SYSTEM_CATEGORY,USER_PUBLIC'
const SUGGESTED_TYPES = `SYSTEM_ASSET,${GROUP_TYPES}`

const communitiesPage = paginatedSchema(communitySchema)

/** The viewer's communities of some types, favorites first and then by activity (P-051). */
function mine(type: string) {
  return apiRequest({
    method: 'GET',
    path: '/api/v1/communities',
    query: { mine: 'true', type },
    schema: communitiesPage,
  })
}

/**
 * Data of the "Your interests" column (specs/backend-answer-1125 BB-14 to BB-16). Each section
 * degrades on its own (H-19): a failed request empties only that section. Unexpected failures are
 * already reported by the API client.
 *
 * - Groups and Assets: a page each of GET /communities?mine=true&type= (P-051).
 * - People: the viewer's GET /users/{id}/following, with each favorite and in the backend's order.
 * - Suggested: with a session, GET /onboarding/suggestions (the biggest the viewer is not in,
 *   P-052); without one, GET /communities?sort=members.
 * - The assets' prices: one GET /assets?symbols= (P-053).
 *
 * `sampleAssets` is for development only: symbols to show when a signed-in account belongs to no
 * asset community, so the column can be shown with a fresh test account. The caller never passes
 * it in production.
 */
export async function getInterests(
  viewer: Viewer | null,
  { sampleAssets = [] }: { sampleAssets?: readonly string[] } = {},
): Promise<Interests> {
  if (!viewer) {
    const suggested = await guestSuggestions()
    return {
      signedIn: false,
      assets: section([]),
      people: section([]),
      groups: section([]),
      suggested,
    }
  }

  const [groups, assetCommunities, following, suggested] = await Promise.all([
    mine(GROUP_TYPES),
    mine('SYSTEM_ASSET'),
    apiRequest({
      method: 'GET',
      path: '/api/v1/users/:userId/following',
      params: { userId: viewer.id },
      schema: paginatedSchema(userSummarySchema),
    }),
    signedInSuggestions(),
  ])

  const people = following.ok
    ? section(
        // A deleted account is no one to show (P-076, specs/backend-answer-1230 BR-03).
        following.data.items.filter((user) => !user.deleted).map(toPerson),
      )
    : failed
  const base = { signedIn: true, people, suggested }
  if (!assetCommunities.ok) {
    return {
      ...base,
      assets: failed,
      groups: groups.ok ? section(toGroups(groups.data.items)) : failed,
    }
  }

  // Each asset by its symbol and its community's slug, both from the community (BA-10).
  const members = memberAssetCommunities(assetCommunities.data.items).map((community) => ({
    slug: community.slug,
    symbol: assetSymbolOf(community),
    favorite: community.viewerIsFavorite === true,
    member: true,
  }))
  const chosen = members.length > 0 ? members : sampleAssetsOf(sampleAssets)
  const prices = await assetsBySymbol(chosen.map((each) => each.symbol))

  // An asset the catalog does not send drops only its row; the section fails only if the request
  // did. Favorites first: the backend's order is by activity (P-051).
  const assets = prices.ok
    ? section(
        favoritesFirst(
          chosen.flatMap(({ symbol, slug, favorite, member }) => {
            const asset = prices.data.get(symbol.toUpperCase())
            return asset ? [toAssetRow(asset, slug, favorite, member)] : []
          }),
        ),
      )
    : chosen.length === 0
      ? section([])
      : failed

  return {
    ...base,
    assets,
    groups: groups.ok ? section(toGroups(groups.data.items)) : failed,
  }
}

/** The assets of these symbols in one request (P-053), by their symbol in capitals. */
async function assetsBySymbol(
  symbols: readonly string[],
): Promise<{ ok: true; data: Map<string, RawAsset> } | { ok: false }> {
  if (symbols.length === 0) return { ok: true, data: new Map() }
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/assets',
    query: { symbols: symbols.join(',') },
    schema: paginatedSchema(assetSchema),
  })
  if (!result.ok) return failed
  return {
    ok: true,
    data: new Map(result.data.items.map((each) => [each.symbol.toUpperCase(), each])),
  }
}

/** Suggested with a session: the biggest communities the viewer is not in, no people (P-052). */
async function signedInSuggestions() {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/onboarding/suggestions',
    query: { communities: String(SUGGESTION_COUNT.signedIn), users: '0' },
    schema: onboardingSuggestionsSchema,
  })
  if (!result.ok) return failed
  const items = keepValidItems(
    result.data.communities,
    suggestedCommunitySchema,
    'GET /api/v1/onboarding/suggestions',
  )
  return section(toSuggestions(items, SUGGESTION_COUNT.signedIn))
}

/** Suggested without a session: the biggest communities of the site (P-052), no personal channel. */
async function guestSuggestions() {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/communities',
    query: { sort: 'members', type: SUGGESTED_TYPES },
    schema: communitiesPage,
  })
  return result.ok ? section(toSuggestions(result.data.items, SUGGESTION_COUNT.guest)) : failed
}

/** Each sample symbol with the slug the backend gives an asset's community (lower case, `-`). */
function sampleAssetsOf(symbols: readonly string[]) {
  return symbols.map((symbol) => ({
    symbol,
    favorite: false,
    // Not a member: its star would fail with NOT_MEMBER and go back (2026-12-08).
    member: false,
    slug: symbol.toLowerCase().replace(/\//g, '').replace(/\./g, '-'),
  }))
}
