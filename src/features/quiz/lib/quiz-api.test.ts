import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_USER } from '@/mocks/demo-user'
import { MOCK_ROUTES } from '@/mocks/handlers'
import { quizOptionId, quizQuestionId, resetMockQuiz } from '@/mocks/quiz'
import type { MockRoute } from '@/mocks/types'
import {
  getQuizContent,
  getQuizProgressOf,
  getQuizStats,
  restartQuizOf,
  saveQuizAnswerAs,
  toQuizProgress,
} from './quiz-api'

// The real client against the mock routes (specs/investor-quiz T-03); a route left out reaches a
// fetch that always fails, and an extra route answers what a test needs.
const state = vi.hoisted(() => ({
  routes: [] as readonly MockRoute[],
  locale: 'en',
  reported: [] as unknown[],
}))

vi.mock('next-intl/server', () => ({ getLocale: async () => state.locale }))
vi.mock('@/lib/observability/report-error', () => ({
  reportError: (error: unknown) => state.reported.push(error),
}))
vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  const { keepValidItems } = await import('@/lib/api/helpers')
  const { invalidInput } = await import('@/lib/api/errors')
  const { noContentSchema } = await import('@/lib/api/schemas')
  const failingFetch = () => Promise.reject(new Error('offline'))
  return {
    invalidInput,
    noContentSchema,
    keepValidItems: (items: unknown[], schema: Parameters<typeof keepValidItems>[1]) =>
      keepValidItems(items, schema, () => {}),
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) =>
      createApiClient({ baseUrl: 'http://mock', fetch: failingFetch, mocks: state.routes })(
        request,
      ),
  }
})

const CONTENT = '/api/v1/quiz'
const without = (...paths: string[]) => MOCK_ROUTES.filter((route) => !paths.includes(route.path))

/** The content route answering `body`, and remembering each query it got. */
function answering(body: unknown, queries: Record<string, string>[] = []): MockRoute[] {
  const route = MOCK_ROUTES.find((each) => each.path === CONTENT)!
  return [
    ...without(CONTENT),
    {
      ...route,
      handler: ({ query }) => {
        queries.push(query)
        return { status: 200, body }
      },
    },
  ]
}

const question = (position: number, id: string) => ({
  id,
  position,
  dimension: 'risk',
  kind: 'SCALE_7',
  text: `Question ${position}`,
  options: [
    { id: '00000000-0000-4000-8000-0000000000a1', text: 'No' },
    { id: '00000000-0000-4000-8000-0000000000a2', text: 'Yes' },
  ],
})

beforeEach(() => {
  state.routes = MOCK_ROUTES
  state.locale = 'en'
  state.reported = []
  resetMockQuiz(DEMO_USER.id, DEMO_USER.id)
})

describe('getQuizContent', () => {
  it('asks in the page language and answers the content (QZ-19)', async () => {
    const queries: Record<string, string>[] = []
    state.routes = answering({ dimensions: [], questions: [], investors: [] }, queries)
    state.locale = 'pt'
    await getQuizContent()
    expect(queries).toEqual([{ locale: 'pt' }])

    state.routes = MOCK_ROUTES
    state.locale = 'en'
    const result = await getQuizContent()
    if (!result.ok) throw new Error('failed')
    expect(result.data.questions).toHaveLength(50)
    expect(result.data.questions[0]?.options[0]?.text).toBe('Not me at all')
    expect(result.data.dimensions[0]?.name).toBe('Your horizon')
    // How many investors, never who (QZ-09, QZ-22).
    expect(result.data.investorCount).toBe(10)
    expect(JSON.stringify(result.data)).not.toContain('Buffett')
  })

  it('orders by position, takes any kind and drops a malformed question', async () => {
    state.routes = answering({
      dimensions: [{ slug: 'risk', name: 'Risk', leftLabel: 'L', rightLabel: 'R' }, { slug: 1 }],
      questions: [
        question(2, '00000000-0000-4000-8000-000000000002'),
        { id: 'broken' },
        question(1, '00000000-0000-4000-8000-000000000001'),
      ],
      investors: [],
    })
    const result = await getQuizContent()
    if (!result.ok) throw new Error('failed')
    expect(result.data.questions.map((each) => each.text)).toEqual(['Question 1', 'Question 2'])
    expect(result.data.dimensions).toHaveLength(1)
  })

  it('answers the failure when the request fails', async () => {
    state.routes = without(CONTENT)
    expect((await getQuizContent()).ok).toBe(false)
  })
})

describe('the progress', () => {
  it('reads, saves one answer at a time and starts again with the session userId', async () => {
    const empty = await getQuizProgressOf(DEMO_USER.id)
    expect(empty).toEqual({
      ok: true,
      data: { answered: 0, total: 50, answers: {}, preview: null, result: null },
    })
    const saved = await saveQuizAnswerAs(DEMO_USER.id, {
      questionId: quizQuestionId(1),
      optionId: quizOptionId(1, 2),
    })
    expect(saved.ok && saved.data.answers).toEqual({ [quizQuestionId(1)]: quizOptionId(1, 2) })
    expect((await restartQuizOf(DEMO_USER.id)).ok).toBe(true)
    const again = await getQuizProgressOf(DEMO_USER.id)
    expect(again.ok && again.data.answered).toBe(0)
  })

  it('checks the ids before the network', async () => {
    state.routes = []
    const result = await saveQuizAnswerAs(DEMO_USER.id, { questionId: 'nope', optionId: 'x' })
    expect(result).toMatchObject({ ok: false, kind: 'expected' })
  })

  it('answers 422 INVALID_ANSWER for an option of another question', async () => {
    const result = await saveQuizAnswerAs(DEMO_USER.id, {
      questionId: quizQuestionId(1),
      optionId: quizOptionId(2, 1),
    })
    expect(result).toMatchObject({ ok: false, code: 'INVALID_ANSWER' })
  })

  it('answers the result after the last answer', async () => {
    let last
    for (let n = 1; n <= 50; n++) {
      last = await saveQuizAnswerAs(DEMO_USER.id, {
        questionId: quizQuestionId(n),
        optionId: quizOptionId(n, 4),
      })
    }
    expect(last?.ok && last.data.result?.investor.name).toMatch(/\S/)
    expect(last?.ok && last.data.result?.ranking.length).toBe(5)
  })
})

describe('toQuizProgress', () => {
  const result = {
    investor: {
      slug: 'x',
      name: 'X',
      description: 'D',
      photoUrl: 'https://evil.example/photo.jpg',
      photoLicense: '  ',
    },
    pct: 80,
    you: { risk: 10 },
    investorProfile: { risk: 20 },
    ranking: Array.from({ length: 7 }, (_, i) => ({ slug: `s${i}`, name: `N${i}`, pct: 90 - i })),
    completedAt: '2026-12-26T00:00:00.000Z',
  }

  it('drops a photo from another host and reports it, without the URL', () => {
    const progress = toQuizProgress({ answered: 1, total: 1, answers: [], result })
    expect(progress.result?.investor.photoUrl).toBeNull()
    expect(progress.result?.investor.photoLicense).toBeNull()
    expect(state.reported).toHaveLength(1)
    expect(String(state.reported[0])).not.toContain('evil')
  })

  it('keeps a photo of the backend images, at most 5 in the ranking, and a missing preview', () => {
    const photo =
      'https://hqarefesoovfmibncivu.supabase.co/storage/v1/object/public/quiz/blur-2.jpg'
    const progress = toQuizProgress({
      answered: 6,
      total: 12,
      answers: [],
      preview: { pct: 60, blurLevel: 2, photoUrl: photo },
      result: { ...result, investor: { ...result.investor, photoUrl: photo } },
    })
    expect(progress.preview).toEqual({ pct: 60, blurLevel: 2, photoUrl: photo })
    expect(progress.result?.ranking).toHaveLength(5)
    expect(toQuizProgress({ answered: 0, total: 1, answers: [] }).preview).toBeNull()
    expect(state.reported).toHaveLength(0)
  })
})

describe('the stats (P-075, QZ-22)', () => {
  it('says how many took it and who comes out most, with only what the card shows', async () => {
    state.routes = MOCK_ROUTES
    const result = await getQuizStats()
    if (!result.ok) throw new Error('failed')
    expect(result.data.completed).toBeGreaterThanOrEqual(1240)
    expect(result.data.top).toEqual([
      { name: 'Warren Buffett', pct: 24 },
      { name: 'Jeppe Kirk Bonde', pct: 18 },
      { name: 'Satoshi Nakamoto', pct: 15 },
    ])
  })

  it('fails without throwing when the backend does not have them', async () => {
    state.routes = []
    expect(await getQuizStats()).toMatchObject({ ok: false, kind: 'unexpected' })
  })
})
