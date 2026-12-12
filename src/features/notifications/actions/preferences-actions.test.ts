// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadPreferences } from './load-preferences.action'
import { setPreference } from './set-preference.action'

const deps = vi.hoisted(() => ({
  getViewer: vi.fn(),
  getPreferences: vi.fn(),
  savePreference: vi.fn(),
}))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('../lib/preferences-api', () => deps)

const prefs = {
  reply: true,
  mention: false,
  thesisUpdate: true,
  thesisResolved: true,
  priceAlert: true,
  newFollower: true,
  milestone: true,
  followedThesis: true,
}
const failure = { ok: false, errorKey: 'api.errors.UNAVAILABLE' }
const FAILED = { ok: false, error: 'api.errors.UNAVAILABLE' }
const GUEST = { ok: false, error: 'api.errors.UNAUTHENTICATED' }
const INVALID = { ok: false, error: 'api.errors.INVALID' }

describe('the preferences actions (specs/notification-settings NS-10)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    deps.getViewer.mockResolvedValue({ id: 'u1', username: 'maria' })
  })

  it('loads the session user’s preferences', async () => {
    deps.getPreferences.mockResolvedValue({ ok: true, data: prefs })
    expect(await loadPreferences()).toEqual({ ok: true, data: prefs })
    expect(deps.getPreferences).toHaveBeenCalledWith('u1')
    deps.getPreferences.mockResolvedValue(failure)
    expect(await loadPreferences()).toEqual(FAILED)
  })

  it('saves one as the session’s user, never one the client names', async () => {
    deps.savePreference.mockResolvedValue({ ok: true, data: prefs })
    expect(await setPreference({ type: 'mention', inApp: false, userId: 'u2' })).toEqual({
      ok: true,
      data: prefs,
    })
    expect(deps.savePreference).toHaveBeenCalledWith('u1', 'mention', false)
    deps.savePreference.mockResolvedValue(failure)
    expect(await setPreference({ type: 'mention', inApp: true })).toEqual(FAILED)
  })

  it.each([
    null,
    { type: 'follow', inApp: false },
    { type: 'reply' },
    { type: 'reply', inApp: 'no' },
  ])('refuses bad input before anything: %j', async (raw) => {
    expect(await setPreference(raw)).toEqual(INVALID)
    expect(deps.getViewer).not.toHaveBeenCalled()
  })

  it('asks for an account without a session', async () => {
    deps.getViewer.mockResolvedValue(null)
    expect(await loadPreferences()).toEqual(GUEST)
    expect(await setPreference({ type: 'reply', inApp: false })).toEqual(GUEST)
    expect(deps.savePreference).not.toHaveBeenCalled()
  })
})
