// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPreferences, savePreference } from './preferences-api'

const api = vi.hoisted(() => ({ apiRequest: vi.fn(), dropped: vi.fn() }))
vi.mock('@/lib/api', async () => {
  const { keepValidItems } = await import('@/lib/api/helpers')
  return {
    ...api,
    keepValidItems: (items: unknown[], schema: never) => keepValidItems(items, schema, api.dropped),
  }
})

const listOf = (...preferences: unknown[]) => ({ ok: true, data: { preferences } })
const failure = { ok: false, errorKey: 'api.errors.UNAVAILABLE' }
const allOn = {
  reply: true,
  mention: true,
  thesisUpdate: true,
  thesisResolved: true,
  priceAlert: true,
}

describe('notification preferences (specs/notification-settings, P-058)', () => {
  beforeEach(() => vi.resetAllMocks())

  it('asks for the account’s, and reads each type by the backend’s name', async () => {
    api.apiRequest.mockResolvedValue(
      listOf(
        { type: 'MENTION', inApp: false, email: true },
        { type: 'THESIS_RESOLVED', inApp: false, email: false },
      ),
    )
    expect(await getPreferences('u1')).toEqual({
      ok: true,
      data: { ...allOn, mention: false, thesisResolved: false },
    })
    expect(api.apiRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        path: '/api/v1/users/:userId/notification-preferences',
        params: { userId: 'u1' },
      }),
    )
  })

  it('takes a type it does not send as on, and ignores one it does not know (NS-04)', async () => {
    api.apiRequest.mockResolvedValue(listOf({ type: 'NEW_FOLLOWER', inApp: false, email: false }))
    expect(await getPreferences('u1')).toEqual({ ok: true, data: allOn })
    expect(api.dropped).not.toHaveBeenCalled()
  })

  it('drops and reports a broken item, and keeps the rest', async () => {
    api.apiRequest.mockResolvedValue(
      listOf(
        { type: 'MENTION', inApp: 'no' },
        { type: 'COMMENT_REPLY', inApp: false, email: true },
      ),
    )
    expect(await getPreferences('u1')).toEqual({ ok: true, data: { ...allOn, reply: false } })
    expect(api.dropped).toHaveBeenCalledWith(1, expect.any(Array))
  })

  it('saves one type in the app by its backend name, and answers what was saved', async () => {
    api.apiRequest.mockResolvedValue(
      listOf({ type: 'PRICE_ALERT_TRIGGERED', inApp: false, email: true }),
    )
    expect(await savePreference('u1', 'priceAlert', false)).toEqual({
      ok: true,
      data: { ...allOn, priceAlert: false },
    })
    expect(api.apiRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        params: { userId: 'u1' },
        body: { type: 'PRICE_ALERT_TRIGGERED', inApp: false },
      }),
    )
  })

  it('hands a failure on as it came', async () => {
    api.apiRequest.mockResolvedValue(failure)
    expect(await getPreferences('u1')).toBe(failure)
    expect(await savePreference('u1', 'reply', true)).toBe(failure)
  })
})
