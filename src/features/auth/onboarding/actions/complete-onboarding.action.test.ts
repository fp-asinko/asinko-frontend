// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { completeOnboarding } from './complete-onboarding.action'

// Finish or Skip all (specs/onboarding OB-11), with its dependencies mocked at the edge.
const mocks = vi.hoisted(() => ({
  viewer: vi.fn(),
  mark: vi.fn(),
  redirect: vi.fn(),
}))

vi.mock('@/lib/session', () => ({ getViewer: mocks.viewer }))
vi.mock('../lib/onboarding-api', () => ({ markOnboardingDone: mocks.mark }))
vi.mock('@/i18n/navigation', () => ({ redirect: mocks.redirect }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(fields)) data.set(key, value)
  return data
}

describe('completeOnboarding', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.viewer.mockResolvedValue({ id: 'u-1', username: 'ana' })
    mocks.mark.mockResolvedValue(true)
  })

  it('marks the onboarding with the session userId and goes to next', async () => {
    await completeOnboarding(form({ next: '/es/user/ana', userId: 'someone-else' }))
    expect(mocks.mark).toHaveBeenCalledWith('u-1')
    expect(mocks.redirect).toHaveBeenCalledWith({ locale: 'es', href: '/user/ana' })
  })

  it('goes on when the mark fails', async () => {
    mocks.mark.mockResolvedValue(false)
    await completeOnboarding(form({ next: '/en/hub/macro?tab=new' }))
    expect(mocks.redirect).toHaveBeenCalledWith({ locale: 'en', href: '/hub/macro?tab=new' })
  })

  it('never follows a next outside the site', async () => {
    await completeOnboarding(form({ next: 'https://evil.example' }))
    expect(mocks.redirect).toHaveBeenCalledWith({ locale: 'en', href: '/' })
    await completeOnboarding(form({ next: '//evil.example' }))
    expect(mocks.redirect).toHaveBeenLastCalledWith({ locale: 'en', href: '/' })
  })

  it('sends a guest to log in, back to next, without marking anything', async () => {
    mocks.viewer.mockResolvedValue(null)
    await completeOnboarding(form({ next: '/pt/user/ana' }))
    expect(mocks.mark).not.toHaveBeenCalled()
    expect(mocks.redirect).toHaveBeenCalledWith({
      href: { pathname: '/login', query: { next: '/pt/user/ana' } },
      locale: 'pt',
    })
  })
})
