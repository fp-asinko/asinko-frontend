// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { finishOnboarding } from './finish-onboarding.action'

const mocks = vi.hoisted(() => ({ viewer: vi.fn(), mark: vi.fn() }))
vi.mock('@/lib/session', () => ({ getViewer: mocks.viewer }))
vi.mock('../lib/onboarding-api', () => ({ markOnboardingDone: mocks.mark }))

describe('finishOnboarding (specs/onboarding R2-4)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.viewer.mockResolvedValue({ id: 'u-1', username: 'ana' })
    mocks.mark.mockResolvedValue(true)
  })

  it('marks the onboarding with the session userId', async () => {
    expect(await finishOnboarding()).toEqual({ ok: true, data: null })
    expect(mocks.mark).toHaveBeenCalledWith('u-1')
  })

  it('goes on when the mark fails (OB-11)', async () => {
    mocks.mark.mockResolvedValue(false)
    expect(await finishOnboarding()).toEqual({ ok: true, data: null })
  })

  it('asks for a session', async () => {
    mocks.viewer.mockResolvedValue(null)
    expect(await finishOnboarding()).toEqual({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    expect(mocks.mark).not.toHaveBeenCalled()
  })
})
