import type { RawInterest, RawSuggestedUser } from '@/lib/api/contract'
import { COMMUNITIES, communitySummary } from './fixtures/communities'
import { PROFILES } from './fixtures/users'
import { DEMO_USER } from './demo-user'
import { withTopPost } from './top-post'
import type { MockResponse } from './types'

// The onboarding (E01, MVP-152; backend 2026-10-22, specs/onboarding): the topics to pick and what
// to join and follow for them.

/** The topics of the backend's `dev`, in its order (2026-12-13): names in Spanish only (P-065). */
export const INTERESTS: RawInterest[] = [
  { slug: 'stocks', name: 'Acciones' },
  { slug: 'commodities', name: 'Commodities' },
  { slug: 'crypto', name: 'Crypto' },
  { slug: 'defi', name: 'DeFi' },
  { slug: 'etfs', name: 'ETFs' },
  { slug: 'forex', name: 'Forex' },
  { slug: 'indices', name: 'Índices' },
  { slug: 'ai', name: 'Inteligencia artificial' },
  { slug: 'ipos', name: 'IPOs' },
  { slug: 'layer-1', name: 'Layer 1' },
  { slug: 'macro', name: 'Macro' },
  { slug: 'meme-stocks', name: 'Meme stocks' },
  { slug: 'value-investing', name: 'Value investing' },
]

/**
 * Each fixture community's topics, as the backend tags them: an asset community by its class
 * (crypto), the rest by what they talk about. A geo community comes by country, not by topic.
 */
const TOPICS: Record<string, string[]> = {
  btc: ['crypto'],
  eth: ['crypto', 'layer-1', 'defi'],
  sol: ['crypto', 'layer-1'],
  link: ['crypto', 'defi'],
  avax: ['crypto', 'layer-1'],
  xrp: ['crypto'],
  defi: ['defi', 'crypto'],
  macro: ['macro', 'forex', 'indices', 'commodities'],
  memecoins: ['crypto', 'meme-stocks'],
  'trading-on-chain': ['crypto', 'defi'],
}

const invalid: MockResponse = {
  status: 422,
  body: { error: { code: 'VALIDATION_ERROR', message: 'mock' } },
}

function limit(raw: string | undefined, fallback: number, min: number, max: number) {
  if (raw === undefined) return fallback
  const n = Number(raw)
  return Number.isInteger(n) && n >= min && n <= max ? n : null
}

/**
 * GET /onboarding/suggestions: the communities the viewer is not in, for those topics (the most
 * popular without any), the most members first; and people to follow, the most followed the
 * viewer does not follow yet. The backend picks people by what they published in those
 * communities; the fixtures have too few posts to tell.
 */
export function onboardingSuggestions(query: Record<string, string>): MockResponse {
  const communityLimit = limit(query.communities, 12, 1, 30)
  const userLimit = limit(query.users, 8, 0, 20)
  if (communityLimit === null || userLimit === null) return invalid
  const interests = [
    ...new Set(
      (query.interests ?? '')
        .split(',')
        .map((each) => each.trim().toLowerCase())
        .filter(Boolean),
    ),
  ]

  const communities = COMMUNITIES.filter(
    (each) =>
      each.viewerMembership === null &&
      each.type !== 'PERSONAL_CHANNEL' &&
      (interests.length === 0 ||
        (TOPICS[each.slug] ?? []).some((topic) => interests.includes(topic))),
  )
    .toSorted((a, b) => b.memberCount - a.memberCount || a.name.localeCompare(b.name))
    .slice(0, communityLimit)
    .map((each) => ({
      ...communitySummary(each.slug),
      description: each.description,
      memberCount: each.memberCount,
      topPost: withTopPost(each).topPost ?? null,
    }))

  const users: RawSuggestedUser[] = PROFILES.filter(
    (each) => each.id !== DEMO_USER.id && each.isFollowedByViewer !== true && each.isPublic,
  )
    .toSorted((a, b) => b.followerCount - a.followerCount || a.username.localeCompare(b.username))
    .slice(0, userLimit)
    .map((each) => ({
      id: each.id,
      username: each.username,
      displayName: each.displayName ?? null,
      avatarUrl: each.avatarUrl,
      headline: each.headline ?? null,
      accuracyRate: each.accuracyRate,
    }))

  return { status: 200, body: { communities, users } }
}
