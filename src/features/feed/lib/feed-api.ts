import 'server-only'
import { z } from 'zod'
import { apiRequest, invalidInput, keepValidItems, type ApiResult } from '@/lib/api'
import { communitySchema, feedItemSchema } from '@/lib/api/contract'
import type { CommunityRef, FeedPage } from '../feed.types'
import type { FeedParams } from '../schemas/feed-params.schema'
import { mentionEntities, toCommunityRef, toFeedItem } from './mappers'
import { lookupMentions } from './mention-lookup'

/**
 * The kinds this front draws: a thesis since specs/thesis-detail; AD, where the backend puts it
 * (specs/ads).
 */
const KNOWN_KINDS = new Set(['POST', 'POLL', 'THESIS', 'THOUGHT', 'AD', 'GLOSSARY'])

/**
 * Leaves out, in silence, the items of a kind this front does not know (P-015, specs/backend-answer-
 * 1013 BA-07): the backend will send ads (and other things) inside the feed, which is not a broken
 * contract. An item without a kind is broken: it stays, for keepValidItems to drop and report.
 */
export function knownKinds(items: readonly unknown[]): unknown[] {
  return items.filter((item) => {
    const kind = (item as { kind?: unknown } | null)?.kind
    return typeof kind !== 'string' || KNOWN_KINDS.has(kind)
  })
}

/**
 * Items are validated one by one (keepValidItems), so the envelope accepts anything (H-20). The
 * page's requestId is for the impressions (specs/explore-v1): an odd one only turns them off.
 */
const looseListSchema = z.object({
  items: z.array(z.unknown()),
  nextCursor: z.string().nullable(),
  requestId: z.uuid().nullable().optional().catch(null),
})

/** Opaque cursor from a previous page: checked before the request, never sent as-is if odd. */
const cursorSchema = z.string().regex(/^[A-Za-z0-9_\-=.:]{1,512}$/)

const EXPLORE = '/api/v1/feed/explore'
const FOLLOWING = '/api/v1/feed/following'
/** What a person published, in any community (P-012, specs/backend-adoption BK-02). */
const USER_CONTENT = '/api/v1/users/:userId/content'

/**
 * The feed asks only for what it shows, so a page keeps its 20 items: by its type
 * (specs/feed-type-filter FT-06), thoughts with the posts. Theses since specs/thesis-detail (TD-01),
 * except in a profile's Posts: its theses have their own tab, and it has no type filter.
 */
const KINDS = {
  all: 'POST,POLL,THOUGHT,THESIS',
  posts: 'POST,THOUGHT',
  theses: 'THESIS',
  polls: 'POLL',
} as const
const PROFILE_KINDS = 'POST,POLL,THOUGHT'

function requestFeed(params: FeedParams, cursor: string | undefined) {
  const query: Record<string, string> = {
    kind: params.author ? PROFILE_KINDS : KINDS[params.type],
  }
  if (cursor) query.cursor = cursor
  if (params.author) {
    return apiRequest({
      method: 'GET',
      path: USER_CONTENT,
      params: { userId: params.author },
      query,
      schema: looseListSchema,
    })
  }
  if (params.feed === 'following') {
    return apiRequest({ method: 'GET', path: FOLLOWING, query, schema: looseListSchema })
  }
  if (params.community) query.community = params.community
  return apiRequest({ method: 'GET', path: EXPLORE, query, schema: looseListSchema })
}

/** The filtered community, when there is one: tells a missing community from an empty one. */
function requestCommunity(params: FeedParams) {
  if (!params.community || params.feed === 'following') return Promise.resolve(null)
  return apiRequest({
    method: 'GET',
    path: '/api/v1/communities/:slug',
    params: { slug: params.community },
    schema: communitySchema,
  })
}

/**
 * The community the feed is filtered by: the chip's name, streamed on its own (specs/feed-navigation
 * § 2). NOT_FOUND passes through, for the not-found page. null without a community filter.
 */
/**
 * Whether a community has anything published (specs/community-edit CE-07: "Write the first post"):
 * its first page, without the mentions' lookups getFeed adds. A failure counts as not knowing, so
 * as published: the step is not offered on a guess.
 */
export async function communityHasPosts(slug: string): Promise<boolean> {
  const result = await requestFeed(
    { feed: 'for-you', filter: 'new', type: 'all', community: slug },
    undefined,
  )
  return !result.ok || knownKinds(result.data.items).length > 0
}

export async function getFilteredCommunity(
  params: FeedParams,
): Promise<ApiResult<CommunityRef> | null> {
  const result = await requestCommunity(params)
  if (!result) return null
  return result.ok ? { ok: true, data: toCommunityRef(result.data) } : result
}

/**
 * One page of the Home feed (specs/home/design.md § 5). Never throws: the page decides what a
 * failure means (getOrThrow, notFound or an empty state).
 *
 * - Explore answers an empty page for an unknown community, so the community is fetched in
 *   parallel: NOT_FOUND there makes the page a 404 (backend dev).
 * - Each item carries its community, with its avatar and the viewer's role (P-004, P-010).
 *   Each $ or # mention is resolved on its own (lookupMentions, `entities` by id, P-001). If one
 *   fails, it stays plain text.
 */
export async function getFeed(
  params: FeedParams,
  cursor?: string,
  // The page already resolved the filtered community (getFilteredCommunity): do not ask twice.
  {
    communityResolved = false,
    signedIn = false,
  }: { communityResolved?: boolean; signedIn?: boolean } = {},
): Promise<ApiResult<FeedPage>> {
  const endpoint = params.author ? USER_CONTENT : params.feed === 'following' ? FOLLOWING : EXPLORE
  if (cursor !== undefined && !cursorSchema.safeParse(cursor).success) return invalidInput(endpoint)

  const [feed, filtered] = await Promise.all([
    requestFeed(params, cursor),
    communityResolved ? Promise.resolve(null) : requestCommunity(params),
  ])
  if (filtered && !filtered.ok && filtered.code === 'NOT_FOUND') return filtered
  if (!feed.ok) return feed

  const valid = keepValidItems(knownKinds(feed.data.items), feedItemSchema, `GET ${endpoint}`)
  // $ and # mentions, each one resolved on its own; if one fails, it stays plain text.
  const mentions = await lookupMentions(mentionEntities(valid))
  // Only the Home's Explore says why it shows a card (specs/explore-v1 EX-03), whatever the
  // backend sends elsewhere.
  const explained = endpoint === EXPLORE && !params.community
  // An ad whose link is not http(s) is left out (specs/ads AD-06).
  const items = valid.flatMap((item) => toFeedItem(item, mentions, signedIn, explained) ?? [])

  return {
    ok: true,
    data: {
      items,
      nextCursor: feed.data.nextCursor,
      community: filtered?.ok ? toCommunityRef(filtered.data) : null,
      // A profile's content carries none: no impressions there.
      requestId: feed.data.requestId ?? null,
    },
  }
}

const SEARCH = '/api/v1/search'
/** An asset's id, as the search's `asset=` asks for it (docs/references/api/E04 § Búsqueda). */
const uuidSchema = z.uuid()
/** The backend's cursors are standard base64: they can carry + and /. */
const searchCursorSchema = z.string().regex(/^[A-Za-z0-9_\-=.:+/]{1,512}$/)

/**
 * Search results drawn as the feed draws them (specs/search SR-18): known kinds, each item checked
 * on its own, its mentions resolved. Also for the All tab, whose content came with the entities.
 */
export async function toSearchItems(raw: readonly unknown[], signedIn = false) {
  const valid = keepValidItems(knownKinds(raw), feedItemSchema, `GET ${SEARCH}`)
  const mentions = await lookupMentions(mentionEntities(valid))
  return valid.flatMap((item) => toFeedItem(item, mentions, signedIn, false) ?? [])
}

/**
 * A page of 20 posts, theses and polls of a search (SR-18), or of an asset's results with its id
 * (SR-19). Never throws.
 */
export async function searchContent(
  { q = '', asset, cursor }: { q?: string; asset?: string; cursor?: string },
  { signedIn = false }: { signedIn?: boolean } = {},
): Promise<ApiResult<{ items: FeedPage['items']; nextCursor: string | null }>> {
  const endpoint = `GET ${SEARCH}`
  if (q.length > 100) return invalidInput(endpoint)
  if (asset !== undefined && !uuidSchema.safeParse(asset).success) return invalidInput(endpoint)
  if (cursor !== undefined && !searchCursorSchema.safeParse(cursor).success) {
    return invalidInput(endpoint)
  }

  const query: Record<string, string> = { type: 'content', kind: KINDS.all }
  if (q) query.q = q
  if (asset) query.asset = asset
  if (cursor) query.cursor = cursor
  const result = await apiRequest({
    method: 'GET',
    path: SEARCH,
    query,
    schema: z.object({ content: z.array(z.unknown()), nextCursor: z.string().nullable() }),
  })
  if (!result.ok) return result
  return {
    ok: true,
    data: {
      items: await toSearchItems(result.data.content, signedIn),
      nextCursor: result.data.nextCursor,
    },
  }
}
