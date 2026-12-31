import type {
  RawFeedTeaser,
  RawInterest,
  RawOnboardingQuestion,
  RawProfile,
  RawSignupPrefill,
  RawSuggestedUser,
} from '@/lib/api/contract'
import { COMMUNITIES, communitySummary } from './fixtures/communities'
import { mockId } from './fixtures/ids'
import { POSTS } from './fixtures/posts'
import { PROFILES } from './fixtures/users'
import { DEMO_USER } from './demo-user'
import { savedDisplayNameOf } from './profile-edit'
import { topPostOf } from './top-post'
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
const languageOf = (locale: string | undefined): TopicLocale =>
  locale === 'en' || locale === 'pt' ? locale : 'es'

export function mockInterests(locale: string | undefined): RawInterest[] {
  const language = languageOf(locale)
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
export function onboardingSuggestions(
  query: Record<string, string>,
  caller: string = DEMO_USER.id,
): MockResponse {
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

  // Without interests, the topics of the saved answers (§ 5.3): their groups first, as MATCH.
  const matched = interests.length === 0 ? (ANSWERED_TOPICS.get(caller) ?? []) : []
  const isMatch = (slug: string) => (TOPICS[slug] ?? []).some((topic) => matched.includes(topic))
  const language = languageOf(query.locale)

  const communities = COMMUNITIES.filter(
    (each) =>
      each.viewerMembership === null &&
      each.type !== 'PERSONAL_CHANNEL' &&
      (interests.length === 0 ||
        (TOPICS[each.slug] ?? []).some((topic) => interests.includes(topic))),
  )
    .toSorted(
      (a, b) =>
        Number(isMatch(b.slug)) - Number(isMatch(a.slug)) ||
        b.memberCount - a.memberCount ||
        a.name.localeCompare(b.name),
    )
    .slice(0, communityLimit)
    .map((each) => {
      const top = topPostOf(each.id)
      return {
        ...communitySummary(each.slug),
        description: each.description,
        memberCount: each.memberCount,
        topPost: top ? teaserOf(top.id) : null,
        reason: isMatch(each.slug) ? ('MATCH' as const) : null,
        topics: (TOPICS[each.slug] ?? []).map((slug) => topicOf(slug, language)),
      }
    })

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
      identity: identityOf(each),
      badges: each.badges ?? [],
      resolvedTheses: each.correctCount + each.incorrectCount,
      activeCommunities: activeCommunitiesOf(each.id),
      latestPost: latestPostOf(each.id),
    }))

  return { status: 200, body: { communities, users } }
}

/** A topic in a language: the slug, if the fixtures do not name it. */
function topicOf(slug: string, language: TopicLocale) {
  return { slug, name: TOPIC_NAMES[slug]?.[language] ?? slug }
}

/** The fixtures have no identity: with a display name, REAL; without one, ALIAS. */
export function identityOf(profile: RawProfile): 'REAL' | 'ALIAS' {
  return profile.identity ?? (profile.displayName ? 'REAL' : 'ALIAS')
}

/** A post of the fixtures as a feed teaser (§ 5.5), or null if it is not there. */
function teaserOf(postId: string): RawFeedTeaser | null {
  const post = POSTS.find((each) => each.id === postId)
  if (!post) return null
  return {
    id: post.id,
    title: post.title,
    type: 'POST',
    community: { slug: post.community.slug },
    author: { username: post.creator?.username ?? 'asinko' },
    createdAt: post.createdAt,
    meta: { score: post.score, commentCount: post.commentCount },
  }
}

/** Their newest post, as a teaser. */
function latestPostOf(userId: string): RawFeedTeaser | null {
  const newest = POSTS.filter((post) => post.creator?.id === userId && !post.deleted).reduce<
    (typeof POSTS)[number] | null
  >((best, post) => (!best || post.createdAt > best.createdAt ? post : best), null)
  return newest ? teaserOf(newest.id) : null
}

/** The groups where they published most, up to 3 (§ 5.5): by number of posts in the fixtures. */
function activeCommunitiesOf(userId: string) {
  const counts = new Map<string, number>()
  for (const post of POSTS) {
    if (post.creator?.id !== userId || post.deleted || post.community.type === 'PERSONAL_CHANNEL') {
      continue
    }
    counts.set(post.community.slug, (counts.get(post.community.slug) ?? 0) + 1)
  }
  return [...counts]
    .toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([slug]) => ({ slug }))
}

// The onboarding's three questions (§ 5.3), as `dev` has them: examples until the PO writes the real
// ones. The third depends on the first: a beginner and a professional get their own.

type Texts = Record<TopicLocale, string>
type QuestionSeed = {
  n: number
  slug: string
  text: Texts
  showIf?: { question: number; options: number[] }
  options: { n: number; slug: string; text: Texts; topics?: string[] }[]
}

/** The ids of the questions (ns 40) and their options (ns 41). */
export const question = (n: number) => mockId(40, n)
export const option = (n: number) => mockId(41, n)

const QUESTIONS: QuestionSeed[] = [
  {
    n: 1,
    slug: 'experience',
    text: {
      en: 'How long have you been investing?',
      es: '¿Cuánto llevas invirtiendo?',
      pt: 'Há quanto tempo você investe?',
    },
    options: [
      {
        n: 1,
        slug: 'beginner',
        text: { en: 'Just starting', es: 'Recién empiezo', pt: 'Estou começando' },
      },
      { n: 2, slug: 'some', text: { en: 'A few years', es: 'Algunos años', pt: 'Alguns anos' } },
      {
        n: 3,
        slug: 'pro',
        text: { en: "It's my job", es: 'Es mi trabajo', pt: 'É o meu trabalho' },
      },
    ],
  },
  {
    n: 2,
    slug: 'interest',
    text: {
      en: 'What interests you most?',
      es: '¿Qué te interesa más?',
      pt: 'O que mais te interessa?',
    },
    options: [
      {
        n: 4,
        slug: 'crypto',
        text: { en: 'Crypto', es: 'Cripto', pt: 'Cripto' },
        topics: ['crypto', 'defi'],
      },
      {
        n: 5,
        slug: 'stocks',
        text: { en: 'Stocks', es: 'Acciones', pt: 'Ações' },
        topics: ['stocks'],
      },
      {
        n: 6,
        slug: 'macro',
        text: {
          en: 'The economy and markets',
          es: 'Economía y mercados',
          pt: 'Economia e mercados',
        },
        topics: ['macro'],
      },
    ],
  },
  {
    n: 3,
    slug: 'beginner-goal',
    text: {
      en: 'What do you want first?',
      es: '¿Qué quieres lograr primero?',
      pt: 'O que você quer primeiro?',
    },
    showIf: { question: 1, options: [1] },
    options: [
      {
        n: 7,
        slug: 'learn',
        text: {
          en: 'Learn from the best',
          es: 'Aprender de los que saben',
          pt: 'Aprender com quem sabe',
        },
      },
      {
        n: 8,
        slug: 'first',
        text: {
          en: 'Make my first trade',
          es: 'Hacer mi primera inversión',
          pt: 'Fazer meu primeiro investimento',
        },
      },
    ],
  },
  {
    n: 4,
    slug: 'pro-style',
    text: {
      en: 'How would you describe your style?',
      es: '¿Cómo describirías tu estilo?',
      pt: 'Como você descreveria seu estilo?',
    },
    showIf: { question: 1, options: [3] },
    options: [
      {
        n: 9,
        slug: 'long',
        text: { en: 'Long term', es: 'Largo plazo', pt: 'Longo prazo' },
        topics: ['value-investing'],
      },
      { n: 10, slug: 'short', text: { en: 'Trading', es: 'Trading', pt: 'Trading' } },
    ],
  },
]

/** GET /onboarding/questions?locale=: the examples, in that language (Spanish without one). */
export function mockOnboardingQuestions(locale: string | undefined): RawOnboardingQuestion[] {
  const language = languageOf(locale)
  return QUESTIONS.map((seed) => ({
    id: question(seed.n),
    slug: seed.slug,
    text: seed.text[language],
    showIf: seed.showIf
      ? { questionId: question(seed.showIf.question), optionIds: seed.showIf.options.map(option) }
      : null,
    options: seed.options.map((each) => ({
      id: option(each.n),
      slug: each.slug,
      text: each.text[language],
    })),
  }))
}

/** Each account's saved answers' topics, in memory (§ 5.3). */
const ANSWERED_TOPICS = new Map<string, string[]>()
/** When each account answered (P-074). */
const ANSWERED_AT = new Map<string, string>()

/** P-074 (implemented 2026-12-30): when the account answered the questions, or null. */
export function onboardingAnsweredAt(userId: string): string | null {
  return ANSWERED_AT.get(userId) ?? null
}

const invalidAnswer = (index: number): MockResponse => ({
  status: 422,
  body: { error: { code: 'INVALID_ANSWER', message: 'mock', index } },
})

/**
 * PUT /users/{userId}/onboarding-answers as the backend checks it: each answer an option of its
 * question, no question twice, none hidden by `showIf` with the other answers. Replaces the saved
 * ones and answers their topics.
 */
export function saveMockOnboardingAnswers(
  userId: string,
  body: unknown,
  caller: string,
): MockResponse {
  if (userId !== caller) {
    return { status: 403, body: { error: { code: 'USER_MISMATCH', message: 'mock' } } }
  }
  const answers = (body as { answers?: unknown } | null)?.answers
  if (!Array.isArray(answers)) return invalid
  const chosen = new Map<number, number>()
  for (const [index, raw] of answers.entries()) {
    const { questionId, optionId } = (raw ?? {}) as Record<string, unknown>
    const seed = QUESTIONS.find((each) => question(each.n) === questionId)
    const picked = seed?.options.find((each) => option(each.n) === optionId)
    if (!seed || !picked || chosen.has(seed.n)) return invalidAnswer(index)
    chosen.set(seed.n, picked.n)
  }
  for (const [index, raw] of answers.entries()) {
    const seed = QUESTIONS.find(
      (each) => question(each.n) === (raw as { questionId: string }).questionId,
    )
    if (seed?.showIf && !seed.showIf.options.includes(chosen.get(seed.showIf.question) ?? -1)) {
      return invalidAnswer(index)
    }
  }
  const topics = [
    ...new Set(
      QUESTIONS.flatMap((seed) =>
        seed.options.filter((each) => chosen.get(seed.n) === each.n),
      ).flatMap((each) => each.topics ?? []),
    ),
  ]
  ANSWERED_TOPICS.set(userId, topics)
  ANSWERED_AT.set(userId, new Date().toISOString())
  return { status: 200, body: { suggestedTopics: topics } }
}

/**
 * GET /users/{userId}/signup-prefill: the demo came with Google (its name, no photo); a new Google
 * account, its name; any other account, by email: nothing.
 */
export function mockSignupPrefill(
  userId: string,
  caller: string,
  email: string | null,
): MockResponse {
  if (userId !== caller) {
    return { status: 403, body: { error: { code: 'USER_MISMATCH', message: 'mock' } } }
  }
  const google = userId === DEMO_USER.id || email?.endsWith('@gmail.com') === true
  const local = email?.split('@')[0]?.replace(/[^a-zA-Z0-9_]/g, '_') ?? null
  const prefill: RawSignupPrefill = google
    ? {
        provider: 'GOOGLE',
        name: userId === DEMO_USER.id ? 'Demo Trader' : 'New Trader',
        avatarUrl: null,
        usernameSuggestion: local,
        identitySuggestion: 'ALIAS',
        isPublicSuggestion: true,
      }
    : {
        provider: 'EMAIL',
        name: null,
        avatarUrl: null,
        usernameSuggestion: null,
        identitySuggestion: null,
        isPublicSuggestion: null,
      }
  return { status: 200, body: prefill }
}

/**
 * GET /users/{userId} (§ 5.4): the User. For the owner, also the saved name, the topics of their
 * groups (the demo's memberships; anyone else's, none) and when they answered (P-074). Private and
 * not the owner: 404, as the backend.
 */
export function mockUser(userId: string, caller: string, locale: string | undefined): MockResponse {
  const profile = PROFILES.find((each) => each.id === userId)
  const own = userId === caller
  if (!profile || (!profile.isPublic && !own)) {
    return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'mock' } } }
  }
  const language = languageOf(locale)
  const topics =
    userId === DEMO_USER.id
      ? [
          ...new Set(
            COMMUNITIES.filter((each) => each.viewerMembership !== null).flatMap(
              (each) => TOPICS[each.slug] ?? [],
            ),
          ),
        ]
      : []
  return {
    status: 200,
    body: {
      ...profile,
      identity: identityOf(profile),
      savedDisplayName: own ? savedDisplayNameOf(profile) : null,
      interests: own ? topics.map((slug) => topicOf(slug, language)) : null,
      onboardingAnsweredAt: own ? onboardingAnsweredAt(userId) : undefined,
    },
  }
}
