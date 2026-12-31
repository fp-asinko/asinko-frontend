import 'server-only'
import { apiRequest, invalidInput, keepValidItems, type ApiResult } from '@/lib/api'
import {
  assetPageSchema,
  assetSchema,
  searchCommunitySchema,
  searchResultSchema,
  searchUserSchema,
  type RawAsset,
  type RawSearchCommunity,
  type RawSearchUser,
} from '@/lib/api/contract'
import { communityPath } from '@/lib/communities/paths'
import { allowedImageUrl } from '@/lib/images'
import type {
  AssetHit,
  AssetLookup,
  GroupHit,
  HitsPage,
  SearchAll,
  SearchHits,
  UserHit,
} from '../search.types'
import { searchCursorSchema, searchTextSchema } from '../schemas/search-params.schema'
import type { PreviewScope } from './prefix'
import type { SearchTab } from './search-path'

// E04 search (MVP-193, docs/references/api/E04 § Búsqueda). Never throws: a failure comes back as
// a result, and the page or the action decides what it means.

const SEARCH = 'GET /api/v1/search'
/** The preview without a prefix shows three of each; with one, eight of that kind (Q6). */
export const PREVIEW_EACH = 3
export const PREVIEW_SCOPED = 8
/** The results' right column: five groups and five people, as Reddit's. */
export const ASIDE_EACH = 5

const TAB_TYPES = {
  assets: 'asset',
  groups: 'community',
  users: 'user',
  posts: 'content',
} as const satisfies Record<SearchTab, string>

export function toAssetHit(raw: RawAsset): AssetHit {
  return {
    kind: 'asset',
    symbol: raw.symbol,
    exchange: raw.exchange,
    name: raw.name,
    logoUrl: allowedImageUrl(raw.logoUrl ?? null),
    price: raw.price,
    priceChangePct: raw.priceChangePct,
    href: communityPath('asset', raw.symbol),
  }
}

export function toGroupHit(raw: RawSearchCommunity): GroupHit {
  return {
    kind: 'group',
    slug: raw.slug,
    name: raw.name,
    avatarUrl: allowedImageUrl(raw.avatarUrl),
    memberCount: raw.memberCount,
    description: raw.description?.trim() || null,
    colorKey: raw.slug,
    href: communityPath('group', raw.slug),
    viewerMembership: raw.viewerMembership,
  }
}

export function toUserHit(raw: RawSearchUser): UserHit {
  return {
    kind: 'user',
    username: raw.username,
    displayName: raw.displayName ?? null,
    avatarUrl: allowedImageUrl(raw.avatarUrl),
    accuracyRate: raw.accuracyRate ?? null,
    href: communityPath('user', raw.username),
  }
}

/** The three lists, each item checked on its own (api-integration.md § Listas). */
function hitsOf(data: { assets: unknown[]; communities: unknown[]; users: unknown[] }): SearchHits {
  return {
    assets: keepValidItems(data.assets, assetSchema, SEARCH).map(toAssetHit),
    groups: keepValidItems(data.communities, searchCommunitySchema, SEARCH).map(toGroupHit),
    users: keepValidItems(data.users, searchUserSchema, SEARCH)
      // A deleted account is no one to show (P-076, specs/backend-answer-1230 BR-03).
      .filter((user) => !user.deleted)
      .map(toUserHit),
  }
}

const EMPTY: SearchHits = { assets: [], groups: [], users: [] }

function request(query: Record<string, string>) {
  return apiRequest({ method: 'GET', path: '/api/v1/search', query, schema: searchResultSchema })
}

/**
 * The panel's preview (SR-06, SR-09): three of each without a prefix, eight of one kind with it.
 * The content the backend adds is dropped: the panel only offers "in posts".
 */
export async function previewSearch(
  q: string,
  scope: PreviewScope | null,
): Promise<ApiResult<SearchHits>> {
  if (!searchTextSchema.safeParse(q).success) return invalidInput(SEARCH)
  if (!q.trim()) return { ok: true, data: EMPTY }
  const result = await request(scope ? { q, type: scope } : { q })
  if (!result.ok) return result
  const hits = hitsOf(result.data)
  const size = scope ? PREVIEW_SCOPED : PREVIEW_EACH
  return {
    ok: true,
    data: {
      assets: hits.assets.slice(0, size),
      groups: hits.groups.slice(0, size),
      users: hits.users.slice(0, size),
    },
  }
}

/** The All tab (SR-18): three of each and the content as it came, for the feed to draw. */
export async function searchAll(q: string): Promise<ApiResult<SearchAll>> {
  if (!searchTextSchema.safeParse(q).success) return invalidInput(SEARCH)
  const result = await request({ q })
  if (!result.ok) return result
  const hits = hitsOf(result.data)
  return {
    ok: true,
    data: {
      assets: hits.assets.slice(0, PREVIEW_EACH),
      groups: hits.groups.slice(0, PREVIEW_EACH),
      users: hits.users.slice(0, PREVIEW_EACH),
      content: result.data.content,
    },
  }
}

/** The results' right column (specs/search SR-18): groups and people, five of each. */
export async function searchAside(
  q: string,
): Promise<ApiResult<Pick<SearchHits, 'groups' | 'users'>>> {
  if (!searchTextSchema.safeParse(q).success) return invalidInput(SEARCH)
  const result = await request({ q })
  if (!result.ok) return result
  const hits = hitsOf(result.data)
  return {
    ok: true,
    data: { groups: hits.groups.slice(0, ASIDE_EACH), users: hits.users.slice(0, ASIDE_EACH) },
  }
}

/** A page of 20 of the assets, groups or people tab (SR-18). */
export async function searchHits(
  tab: Exclude<SearchTab, 'posts'>,
  q: string,
  cursor?: string,
): Promise<ApiResult<HitsPage>> {
  if (!searchTextSchema.safeParse(q).success) return invalidInput(SEARCH)
  if (cursor !== undefined && !searchCursorSchema.safeParse(cursor).success) {
    return invalidInput(SEARCH)
  }
  const result = await request({ q, type: TAB_TYPES[tab], ...(cursor ? { cursor } : {}) })
  if (!result.ok) return result
  return { ok: true, data: { ...hitsOf(result.data), nextCursor: result.data.nextCursor } }
}

/**
 * An asset by its symbol (SR-19), for its results. An ambiguous symbol answers its markets, which
 * the search lists (the client does not carry the 422's details).
 */
export async function lookupAsset(
  symbol: string,
  exchange?: string,
): Promise<ApiResult<AssetLookup>> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/assets/:symbol',
    params: { symbol },
    query: exchange ? { exchange } : undefined,
    schema: assetPageSchema,
  })
  if (result.ok) {
    return { ok: true, data: { kind: 'found', asset: toAssetHit(result.data), id: result.data.id } }
  }
  if (result.code === 'NOT_FOUND') return { ok: true, data: { kind: 'missing' } }
  if (result.code !== 'AMBIGUOUS_SYMBOL') return result

  const markets = await request({ q: symbol, type: 'asset' })
  if (!markets.ok) return markets
  const same = hitsOf(markets.data).assets.filter(
    (each) => each.symbol.toLowerCase() === symbol.toLowerCase(),
  )
  return {
    ok: true,
    data: same.length ? { kind: 'ambiguous', markets: same } : { kind: 'missing' },
  }
}
