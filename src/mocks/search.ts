import type { RawContentFeedItem } from '@/lib/api/contract'
import { ASSETS } from './fixtures/assets'
import { COMMUNITIES } from './fixtures/communities'
import { PROFILES, summary } from './fixtures/users'
import { paginate } from './paginate'

// E04 search (MVP-193) as the backend answers it (docs/references/api/E04 § Búsqueda): accents and
// case ignored; one letter only by prefix and never content; exact, then prefix, then contains.

const PREVIEW_SIZE = 10
const TYPES = ['asset', 'community', 'user', 'content'] as const
type SearchType = (typeof TYPES)[number]
const SEARCHABLE_COMMUNITIES = new Set(['USER_PUBLIC', 'SYSTEM_GEO', 'SYSTEM_CATEGORY'])
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const fold = (value: string | null | undefined) =>
  (value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

function matcher(q: string) {
  const term = fold(q)
  const hits = (value: string | null | undefined) =>
    q.length > 1 ? fold(value).includes(term) : fold(value).startsWith(term)
  /** 0 exact, 1 starts with, 2 contains: the backend's order. */
  const rank = (...values: Array<string | null | undefined>) => {
    if (fold(values[0]) === term) return 0
    return values.some((value) => fold(value).startsWith(term)) ? 1 : 2
  }
  return { hits, rank }
}

type Matcher = ReturnType<typeof matcher>

function assets(m: Matcher) {
  return ASSETS.filter((each) => m.hits(each.symbol) || m.hits(each.name)).sort(
    (a, b) => m.rank(a.symbol) - m.rank(b.symbol) || a.symbol.localeCompare(b.symbol),
  )
}

function communities(m: Matcher) {
  return COMMUNITIES.filter(
    (each) =>
      SEARCHABLE_COMMUNITIES.has(each.type) &&
      (m.hits(each.name) || m.hits(each.slug) || m.hits(each.description)),
  )
    .sort(
      (a, b) => m.rank(a.slug, a.name) - m.rank(b.slug, b.name) || b.memberCount - a.memberCount,
    )
    .map(({ id, slug, name, type, avatarUrl, memberCount, viewerMembership, description }) => ({
      id,
      slug,
      name,
      type,
      avatarUrl,
      memberCount,
      // P-064 (implemented 2026-12-15): the group's description, as its page's.
      description,
      // P-060 (implemented 2026-12-15): the demo viewer's; the front ignores it without a session.
      viewerMembership: viewerMembership ?? null,
    }))
}

function users(m: Matcher) {
  return PROFILES.filter(
    (each) => each.isPublic && (m.hits(each.username) || m.hits(each.displayName)),
  )
    .sort((a, b) => m.rank(a.username) - m.rank(b.username) || a.username.localeCompare(b.username))
    .map((each) => {
      const name = each.displayName?.trim()
      return {
        ...summary(each.username),
        // The backend's visibleDisplayName: null when it says the same as the username.
        displayName: name && name.toLowerCase() !== each.username.toLowerCase() ? name : null,
      }
    })
}

function texts(item: RawContentFeedItem): Array<string | null | undefined> {
  switch (item.kind) {
    case 'POST':
    case 'THOUGHT':
      return [item.content.title, item.content.body, item.content.imageAlt]
    case 'POLL':
      return [item.content.question, ...item.content.options.map((option) => option.label)]
    case 'THESIS':
      return [item.content.claim, item.content.reasoning]
  }
}

/** What mentions the asset, its theses and what is published in its community. */
function about(item: RawContentFeedItem, assetId: string) {
  if (item.kind === 'THESIS' && item.content.asset?.id === assetId) return true
  const community = COMMUNITIES.find((each) => each.id === item.content.communityId)
  if (community?.assetId === assetId) return true
  return (
    (item.kind === 'POST' || item.kind === 'THOUGHT') &&
    (item.content.entities ?? []).some(
      (entity) => entity.type === 'TICKER' && entity.resolvedId === assetId,
    )
  )
}

function content(items: RawContentFeedItem[], q: string, assetId: string | null) {
  const m = q ? matcher(q) : null
  return items.filter(
    (item) =>
      !(item.kind === 'POST' && item.content.deleted) &&
      (!m || texts(item).some((text) => m.hits(text))) &&
      (!assetId || about(item, assetId)),
  )
}

const empty = () => ({
  assets: [] as unknown[],
  communities: [] as unknown[],
  users: [] as unknown[],
  content: [] as unknown[],
  nextCursor: null as string | null,
})

/**
 * GET /api/v1/search. `feed` is the content a viewer can see, newest first, already narrowed by
 * `kind` when the handler was asked for one. Never an error: what is invalid is ignored.
 */
export function mockSearch(query: Record<string, string | undefined>, feed: RawContentFeedItem[]) {
  const result = empty()
  const q = query.q?.trim() ?? ''
  const type = (TYPES as readonly string[]).includes(query.type ?? '')
    ? (query.type as SearchType)
    : null

  if (!type) {
    if (!q) return result
    const m = matcher(q)
    result.assets = assets(m).slice(0, PREVIEW_SIZE)
    result.communities = communities(m).slice(0, PREVIEW_SIZE)
    result.users = users(m).slice(0, PREVIEW_SIZE)
    result.content = q.length > 1 ? content(feed, q, null).slice(0, PREVIEW_SIZE) : []
    return result
  }

  if (type === 'content') {
    const assetId = query.asset || null
    if (assetId !== null && !UUID.test(assetId)) return result
    if (!assetId && q.length < 2) return result
    const page = paginate(content(feed, q.length > 1 ? q : '', assetId), query.cursor)
    return { ...result, content: page.items, nextCursor: page.nextCursor }
  }

  if (!q) return result
  const m = matcher(q)
  const list = type === 'asset' ? assets(m) : type === 'community' ? communities(m) : users(m)
  const page = paginate<unknown>(list, query.cursor)
  const key = type === 'asset' ? 'assets' : type === 'community' ? 'communities' : 'users'
  return { ...result, [key]: page.items, nextCursor: page.nextCursor }
}
