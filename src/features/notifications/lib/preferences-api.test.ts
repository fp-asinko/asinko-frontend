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
  newFollower: true,
  milestone: true,
  thesisResolved: true,
  priceAlert: true,
}
/** The three channels the backend sends since 2026-12-10 (specs/backend-answer-1210 BN-13). */
const pref = (type: string, inApp: boolean) => ({ type, inApp, email: true, push: false })

describe('notification preferences (specs/notification-settings, P-058)', () => {
  beforeEach(() => vi.resetAllMocks())

  it('asks for the account’s, and reads each type by the backend’s name', async () => {
    api.apiRequest.mockResolvedValue(
      listOf(
        pref('MENTION', false),
        pref('THESIS_RESOLVED', false),
        pref('NEW_FOLLOWER', false),
        pref('CONTENT_MILESTONE', false),
      ),
    )
    expect(await getPreferences('u1')).toEqual({
      ok: true,
      data: {
        ...allOn,
        mention: false,
        thesisResolved: false,
        newFollower: false,
        milestone: false,
      },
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
    // The two the front no longer knows (specs/backend-answer-1215 BA-06), until the backend drops them.
    api.apiRequest.mockResolvedValue(
      listOf(
        pref('DIRECT_MESSAGE', false),
        pref('THESIS_UPDATE', false),
        pref('FOLLOWED_THESIS_RESOLVED', false),
      ),
    )
    expect(await getPreferences('u1')).toEqual({ ok: true, data: allOn })
    expect(api.dropped).not.toHaveBeenCalled()
  })

  it('drops and reports a broken item, and keeps the rest', async () => {
    api.apiRequest.mockResolvedValue(
      listOf(
        { type: 'MENTION', inApp: 'no' },
        // Without push: broke the contract since 2026-12-10.
        { type: 'THESIS_UPDATE', inApp: false, email: true },
        pref('COMMENT_REPLY', false),
      ),
    )
    expect(await getPreferences('u1')).toEqual({ ok: true, data: { ...allOn, reply: false } })
    expect(api.dropped).toHaveBeenCalledWith(2, expect.any(Array))
  })

  it('saves only in the app, by its backend name: email and push keep theirs (BN-13)', async () => {
    api.apiRequest.mockResolvedValue(listOf(pref('PRICE_ALERT_TRIGGERED', false)))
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
