import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_USER } from '@/mocks/demo-user'
import { MOCK_ROUTES } from '@/mocks/handlers'
import type { MockRoute } from '@/mocks/types'
import {
  getGroupSuggestions,
  getPeopleSuggestions,
  getQuizEntryOf,
  getOnboardingQuestions,
  getOwnIdentity,
  getSignupPrefillOf,
  markOnboardingDone,
  saveOnboardingAnswersAs,
  toFeedTeaser,
  toGroupSuggestion,
  toPersonSuggestion,
} from './onboarding-api'
import { option, question } from '@/mocks/onboarding'

// The real client against the mock routes (specs/onboarding, task 2); a route left out reaches a
// fetch that always fails, and an extra route answers what a test needs.
const state = vi.hoisted(() => ({ routes: [] as readonly MockRoute[], locale: 'en' }))

vi.mock('next-intl/server', () => ({ getLocale: async () => state.locale }))
const flag = vi.hoisted(() => ({ on: true }))
vi.mock('@/lib/quiz-flag', () => ({ isQuizEnabled: () => flag.on }))

vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  const { keepValidItems } = await import('@/lib/api/helpers')
  const { invalidInput } = await import('@/lib/api/errors')
  const failingFetch = () => Promise.reject(new Error('offline'))
  return {
    invalidInput,
    keepValidItems: (items: unknown[], schema: Parameters<typeof keepValidItems>[1]) =>
      keepValidItems(items, schema, () => {}),
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) =>
      createApiClient({ baseUrl: 'http://mock', fetch: failingFetch, mocks: state.routes })(
        request,
      ),
  }
})

const SUGGESTIONS = '/api/v1/onboarding/suggestions'
const without = (...paths: string[]) => MOCK_ROUTES.filter((route) => !paths.includes(route.path))

/** The suggestions route answering `body`, and remembering each query it got. */
function answering(body: unknown, queries: Record<string, string>[] = []): MockRoute[] {
  const route = MOCK_ROUTES.find((each) => each.path === SUGGESTIONS)!
  return [
    ...without(SUGGESTIONS),
    {
      ...route,
      handler: ({ query }) => {
        queries.push(query)
        return { status: 200, body }
      },
    },
  ]
}

const RAW_GROUP = {
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'macro',
  name: 'Macro',
  type: 'SYSTEM_CATEGORY' as const,
  avatarUrl: null,
  viewerMembership: null,
  description: '  Rates, inflation and central banks.  ',
  memberCount: 120,
  topPost: null,
}

/** The route answers its list plus a deleted account (P-076, specs/backend-answer-1230 BR-03). */
function withDeleted(path: string, key: string): readonly MockRoute[] {
  return MOCK_ROUTES.map((route) =>
    route.path === path && route.method === 'GET'
      ? {
          ...route,
          handler: async (context) => {
            const response = await route.handler(context)
            const body = response.body as Record<string, Record<string, unknown>[]>
            const list = body[key]!
            return {
              ...response,
              body: {
                ...body,
                [key]: [
                  ...list,
                  { ...list[0], id: DELETED_ID, username: 'del_7f3a2c91', deleted: true },
                ],
              },
            }
          },
        }
      : route,
  )
}
const DELETED_ID = '00000000-0000-4000-8000-0000000000d1'

describe('onboarding-api', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
    state.locale = 'en'
  })

  it('asks the groups for the saved answers, without topics nor people (R3-4)', async () => {
    const queries: Record<string, string>[] = []
    state.routes = answering({ communities: [RAW_GROUP], users: [] }, queries)
    const groups = await getGroupSuggestions()

    expect(queries[0]).toEqual({
      locale: 'en',
      communities: '12',
      users: '0',
    })
    expect(groups.ok && groups.data).toEqual([
      {
        handle: '#macro',
        slug: 'macro',
        path: '/hub/macro',
        name: 'Macro',
        description: 'Rates, inflation and central banks.',
        memberCount: 120,
        avatarUrl: null,
        colorKey: 'macro',
        match: false,
        topics: [],
        topPost: null,
      },
    ])
  })

  it('drops a malformed group and a personal channel, and keeps the rest', async () => {
    state.routes = answering({
      communities: [
        RAW_GROUP,
        { slug: 'broken' },
        { ...RAW_GROUP, slug: 'maria', type: 'PERSONAL_CHANNEL' },
      ],
      users: [],
    })
    const groups = await getGroupSuggestions()
    expect(groups.ok && groups.data.map((each) => each.slug)).toEqual(['macro'])
  })

  it('opens an asset community by its symbol', () => {
    const btc = toGroupSuggestion({ ...RAW_GROUP, slug: 'btc', name: '$BTC', type: 'SYSTEM_ASSET' })
    expect(btc).toMatchObject({ handle: '$BTC', path: '/asset/BTC', colorKey: 'btc' })
  })

  it('asks the people with the mock and maps them', async () => {
    const people = await getPeopleSuggestions()
    expect(people.ok && people.data.length).toBeGreaterThan(0)
    expect(people.ok && people.data[0]).toMatchObject({
      handle: expect.stringMatching(/^@/),
      path: expect.stringMatching(/^\/user\//),
    })
  })

  it('leaves out a deleted account (specs/backend-answer-1230 BR-03)', async () => {
    const before = await getPeopleSuggestions()
    state.routes = withDeleted('/api/v1/onboarding/suggestions', 'users')
    const after = await getPeopleSuggestions()
    expect(after.ok && after.data.length).toBe(before.ok && before.data.length)
    expect(after.ok && after.data.map((each) => each.handle)).not.toContain('@del_7f3a2c91')
  })

  it('maps a person, dropping a blank name and a foreign image', () => {
    const person = toPersonSuggestion({
      id: '00000000-0000-4000-8000-000000000002',
      username: 'ana',
      displayName: ' ',
      avatarUrl: 'https://evil.example/a.png',
      headline: 'Rates trader',
      accuracyRate: 0.71,
    })
    expect(person).toEqual({
      id: '00000000-0000-4000-8000-000000000002',
      username: 'ana',
      handle: '@ana',
      path: '/user/ana',
      displayName: null,
      headline: 'Rates trader',
      avatarUrl: null,
      accuracyRate: 0.71,
      channelSlug: 'ana',
      identity: null,
      verified: false,
      resolvedTheses: 0,
      communities: [],
      latestPost: null,
    })
  })

  it('maps the fields of revision 3: match, topics, the teaser and the person', () => {
    const group = toGroupSuggestion({
      ...RAW_GROUP,
      slug: 'btc',
      type: 'SYSTEM_ASSET',
      reason: 'MATCH',
      topics: [{ slug: 'crypto', name: 'Crypto' }],
      topPost: { id: 'p-1', title: ' Halving ', type: 'POLL', meta: { voteCount: 40 } },
    })
    expect(group).toMatchObject({
      match: true,
      topics: [{ slug: 'crypto', name: 'Crypto' }],
      topPost: {
        id: 'p-1',
        title: 'Halving',
        type: 'POLL',
        voteCount: 40,
        communityHandle: '$BTC',
      },
    })
    const person = toPersonSuggestion({
      id: '00000000-0000-4000-8000-000000000002',
      username: 'ana',
      displayName: null,
      avatarUrl: null,
      headline: null,
      accuracyRate: 0.8,
      identity: 'ALIAS',
      badges: ['FOUNDER', 'LINKEDIN_VERIFIED'],
      resolvedTheses: 12,
      activeCommunities: [{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }, { slug: 'd' }],
      latestPost: null,
    })
    expect(person).toMatchObject({
      identity: 'ALIAS',
      verified: true,
      resolvedTheses: 12,
      communities: ['a', 'b', 'c'],
    })
  })

  it('maps each kind of teaser, an old one as a post', () => {
    const base = { id: 'x', title: null, community: { slug: 'macro' }, author: { username: 'ana' } }
    expect(toFeedTeaser(base)).toEqual({
      id: 'x',
      title: null,
      communityHandle: '#macro',
      authorHandle: '@ana',
      createdAt: null,
      type: 'POST',
      score: null,
      commentCount: null,
    })
    expect(
      toFeedTeaser({
        ...base,
        type: 'THESIS',
        meta: { conviction: 4, deadline: '2027-01-01T00:00:00Z' },
      }),
    ).toMatchObject({ type: 'THESIS', conviction: 4, deadline: '2027-01-01T00:00:00Z' })
    expect(toFeedTeaser({ id: 'y', title: 'T', type: 'POLL' })).toMatchObject({
      communityHandle: null,
      authorHandle: null,
      voteCount: null,
    })
  })

  it('fails the suggestions when the API fails', async () => {
    state.routes = without(SUGGESTIONS)
    expect(await getGroupSuggestions()).toEqual({ ok: false })
    expect(await getPeopleSuggestions()).toEqual({ ok: false })
  })
})

describe('markOnboardingDone', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
  })

  it('marks the onboarding of the demo user in the mock', async () => {
    expect(await markOnboardingDone(DEMO_USER.id)).toBe(true)
  })

  it('says false when the API refuses it', async () => {
    expect(await markOnboardingDone('00000000-0000-4000-8000-00000000dead')).toBe(false)
  })
})

describe('the questions, the answers and the prefill (revision 3)', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
    state.locale = 'es'
  })

  it("lists the questions in the page's language, with their condition", async () => {
    const questions = await getOnboardingQuestions()
    expect(questions.ok && questions.data[0]?.text).toBe('¿Cuánto llevas invirtiendo?')
    expect(questions.ok && questions.data[2]?.showIf).toEqual({
      questionId: question(1),
      optionIds: [option(1)],
    })
  })

  it('fails the questions when the API fails', async () => {
    state.routes = without('/api/v1/onboarding/questions')
    expect(await getOnboardingQuestions()).toEqual({ ok: false })
  })

  it('saves valid answers, and passes a refused one with its index', async () => {
    const saved = await saveOnboardingAnswersAs(DEMO_USER.id, [
      { questionId: question(1), optionId: option(2) },
    ])
    expect(saved.ok).toBe(true)
    const refused = await saveOnboardingAnswersAs(DEMO_USER.id, [
      { questionId: question(2), optionId: option(4) },
      { questionId: question(1), optionId: option(4) },
    ])
    expect(refused).toMatchObject({ ok: false, code: 'INVALID_ANSWER', index: 1 })
  })

  it('checks the ids before the network', async () => {
    state.routes = []
    const result = await saveOnboardingAnswersAs(DEMO_USER.id, [
      { questionId: '../x', optionId: option(1) },
    ])
    expect(result).toMatchObject({ ok: false, code: 'INVALID' })
  })

  it('maps the prefill, and gives null when it fails', async () => {
    expect(await getSignupPrefillOf(DEMO_USER.id)).toEqual({
      name: 'Demo Trader',
      avatarUrl: null,
      username: expect.any(String),
      identity: 'ALIAS',
      isPublic: true,
    })
    expect(await getSignupPrefillOf('someone-else')).toBeNull()
  })

  it("reads the account's identity, REAL when it fails", async () => {
    expect(await getOwnIdentity(DEMO_USER.id)).toMatch(/^(REAL|ALIAS)$/)
    state.routes = []
    expect(await getOwnIdentity(DEMO_USER.id)).toBe('REAL')
  })
})

describe('getQuizEntryOf (specs/investor-quiz QZ-14, QZ-16)', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
    flag.on = true
  })

  it("answers the quiz's total with the flag on", async () => {
    expect(await getQuizEntryOf(DEMO_USER.id)).toEqual({ total: 50 })
  })

  it('answers nothing with the flag off, without asking', async () => {
    flag.on = false
    state.routes = []
    expect(await getQuizEntryOf(DEMO_USER.id)).toBeNull()
  })

  it('answers nothing when the progress fails', async () => {
    state.routes = without('/api/v1/users/:userId/quiz')
    expect(await getQuizEntryOf(DEMO_USER.id)).toBeNull()
  })
})
