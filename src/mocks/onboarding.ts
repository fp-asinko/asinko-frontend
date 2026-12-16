import type { RawInterest, RawSuggestedUser } from '@/lib/api/contract'
import { COMMUNITIES, communitySummary } from './fixtures/communities'
import { PROFILES } from './fixtures/users'
import { DEMO_USER } from './demo-user'
import { withTopPost } from './top-post'
import type { MockResponse } from './types'

// The onboarding (E01, MVP-152; backend 2026-10-22, specs/onboarding): the topics to pick and what
// to join and follow for them.

type TopicLocale = 'es' | 'en' | 'pt'

/**
 * The topics of the backend's `dev` in its three languages (P-065, 2026-12-15): the names it loaded,
 * copied from GET /interests?locale= on 2026-12-16.
 */
const TOPIC_NAMES: Record<string, Record<TopicLocale, string>> = {
  stocks: { es: 'Acciones', en: 'Stocks', pt: 'Ações' },
  commodities: { es: 'Commodities', en: 'Commodities', pt: 'Commodities' },
  crypto: { es: 'Crypto', en: 'Crypto', pt: 'Cripto' },
  defi: { es: 'DeFi', en: 'DeFi', pt: 'DeFi' },
  etfs: { es: 'ETFs', en: 'ETFs', pt: 'ETFs' },
  forex: { es: 'Forex', en: 'Forex', pt: 'Forex' },
  indices: { es: 'Índices', en: 'Indices', pt: 'Índices' },
  ai: {
    es: 'Inteligencia artificial',
    en: 'Artificial intelligence',
    pt: 'Inteligência artificial',
  },
  ipos: { es: 'IPOs', en: 'IPOs', pt: 'IPOs' },
  'layer-1': { es: 'Layer 1', en: 'Layer 1', pt: 'Layer 1' },
  macro: { es: 'Macro', en: 'Macro', pt: 'Macro' },
  'meme-stocks': { es: 'Meme stocks', en: 'Meme stocks', pt: 'Ações meme' },
  'value-investing': { es: 'Value investing', en: 'Value investing', pt: 'Value investing' },
}

/**
 * GET /interests?locale= as the backend answers it: the names in that language, alphabetical in it.
 * Without a locale, or with one it does not know, in Spanish.
 */
export function mockInterests(locale: string | undefined): RawInterest[] {
  const language: TopicLocale = locale === 'en' || locale === 'pt' ? locale : 'es'
  return Object.entries(TOPIC_NAMES)
    .map(([slug, names]) => ({ slug, name: names[language] }))
    .sort((a, b) => a.name.localeCompare(b.name, language))
}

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
