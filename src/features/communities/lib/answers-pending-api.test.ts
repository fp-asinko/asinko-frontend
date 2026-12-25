import { describe, expect, it, vi } from 'vitest'
import { MOCK_ROUTES } from '@/mocks/handlers'
import { DEMO_USER } from '@/mocks/demo-user'
import { hasPendingAnswers } from './answers-pending-api'

// The real client against the mock routes, or a backend answer given by the test.
const state = vi.hoisted(() => ({ answer: undefined as unknown, request: undefined as unknown }))
vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  return {
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) => {
      state.request = request
      return createApiClient({
        baseUrl: 'http://mock',
        fetch: () =>
          state.answer === undefined
            ? Promise.reject(new Error('offline'))
            : Promise.resolve(Response.json(state.answer)),
        mocks: state.answer === undefined ? MOCK_ROUTES : [],
      })(request)
    },
  }
})

describe('hasPendingAnswers (specs/onboarding OB3-19, P-074)', () => {
  it('is true for the demo user without saved answers, asking their own User', async () => {
    expect(await hasPendingAnswers(DEMO_USER.id)).toBe(true)
    expect(state.request).toMatchObject({
      path: '/api/v1/users/:userId',
      params: { userId: DEMO_USER.id },
    })
  })

  it('is false with saved answers, and without the field (a backend without P-074)', async () => {
    state.answer = { onboardingAnsweredAt: '2026-12-25T10:00:00.000Z' }
    expect(await hasPendingAnswers(DEMO_USER.id)).toBe(false)
    state.answer = {}
    expect(await hasPendingAnswers(DEMO_USER.id)).toBe(false)
    state.answer = undefined
  })

  it('does not ask with an id that is not one', async () => {
    state.request = undefined
    expect(await hasPendingAnswers('../me')).toBe(false)
    expect(state.request).toBeUndefined()
  })
})
