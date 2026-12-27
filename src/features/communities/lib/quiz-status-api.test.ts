import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_USER } from '@/mocks/demo-user'
import { MOCK_ROUTES } from '@/mocks/handlers'
import { getQuizStatus } from './quiz-status-api'

// The real client against the mock routes, or a backend answer given by the test.
const state = vi.hoisted(() => ({ answer: undefined as unknown, on: true }))
vi.mock('@/lib/quiz-flag', () => ({ isQuizEnabled: () => state.on }))
vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  return {
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) =>
      createApiClient({
        baseUrl: 'http://mock',
        fetch: () =>
          state.answer === undefined
            ? Promise.reject(new Error('offline'))
            : Promise.resolve(Response.json(state.answer)),
        mocks: state.answer === undefined ? MOCK_ROUTES : [],
      })(request),
  }
})

beforeEach(() => {
  state.answer = undefined
  state.on = true
})

describe('getQuizStatus (specs/investor-quiz QZ-15, QZ-16)', () => {
  it('says where the quiz stands with the flag on', async () => {
    expect(await getQuizStatus(DEMO_USER.id)).toEqual({ answered: 0, total: 50, finished: false })
  })

  it('says finished when the result came', async () => {
    state.answer = { answered: 12, total: 12, answers: [], result: { any: 'thing' } }
    expect(await getQuizStatus(DEMO_USER.id)).toEqual({ answered: 12, total: 12, finished: true })
  })

  it('answers nothing with the flag off, for another id or without a quiz', async () => {
    state.on = false
    expect(await getQuizStatus(DEMO_USER.id)).toBeNull()
    state.on = true
    expect(await getQuizStatus('not-an-id')).toBeNull()
    state.answer = { answered: 0, total: 0, answers: [] }
    expect(await getQuizStatus(DEMO_USER.id)).toBeNull()
    state.answer = { nope: true }
    expect(await getQuizStatus(DEMO_USER.id)).toBeNull()
  })
})
