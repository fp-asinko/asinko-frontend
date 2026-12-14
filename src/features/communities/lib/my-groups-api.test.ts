import { describe, expect, it, vi } from 'vitest'
import { MOCK_ROUTES } from '@/mocks/handlers'
import { getMyGroupCount } from './my-groups-api'

// The real client against the mock routes; a route left out reaches a fetch that fails.
const state = vi.hoisted(() => ({ offline: false, request: undefined as unknown }))
vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  const { paginatedSchema } = await import('@/lib/api/schemas')
  return {
    paginatedSchema,
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) => {
      state.request = request
      return createApiClient({
        baseUrl: 'http://mock',
        fetch: () => Promise.reject(new Error('offline')),
        mocks: state.offline ? [] : MOCK_ROUTES,
      })(request)
    },
  }
})

describe('getMyGroupCount (specs/onboarding D-06)', () => {
  it('counts the demo user’s groups, without assets or people', async () => {
    const count = await getMyGroupCount()
    expect(count).toEqual(expect.any(Number))
    expect(state.request).toMatchObject({
      query: { mine: 'true', type: 'SYSTEM_GEO,SYSTEM_CATEGORY,USER_PUBLIC' },
    })
  })

  it('is null when it cannot be asked, so the step counts as done', async () => {
    state.offline = true
    expect(await getMyGroupCount()).toBeNull()
    state.offline = false
  })
})
