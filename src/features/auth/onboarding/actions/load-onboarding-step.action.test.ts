// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadOnboardingStep } from './load-onboarding-step.action'

const mocks = vi.hoisted(() => ({
  viewer: vi.fn(),
  topics: vi.fn(),
  groups: vi.fn(),
  people: vi.fn(),
  questions: vi.fn(),
  identity: vi.fn(),
}))
vi.mock('@/lib/session', () => ({ getViewer: mocks.viewer }))
vi.mock('../lib/onboarding-api', () => ({
  getTopics: mocks.topics,
  getGroupSuggestions: mocks.groups,
  getPeopleSuggestions: mocks.people,
  getOnboardingQuestions: mocks.questions,
  getOwnIdentity: mocks.identity,
}))

describe('loadOnboardingStep (specs/onboarding R2-3)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.viewer.mockResolvedValue({ id: 'u-1', username: 'ana' })
    mocks.topics.mockResolvedValue({ ok: true, data: [{ slug: 'macro', name: 'Macro' }] })
    mocks.groups.mockResolvedValue({ ok: true, data: [] })
    mocks.people.mockResolvedValue({ ok: false })
  })

  it('answers each step with its data', async () => {
    expect(await loadOnboardingStep({ step: 'interests' })).toEqual({
      ok: true,
      data: { step: 'interests', topics: [{ slug: 'macro', name: 'Macro' }] },
    })
    expect(await loadOnboardingStep({ step: 'groups', topics: ['macro', 'crypto'] })).toEqual({
      ok: true,
      data: { step: 'groups', groups: [] },
    })
    expect(mocks.groups).toHaveBeenCalledWith(['macro', 'crypto'])
  })

  it('checks the input as the page does: unknown step, bad topics', async () => {
    await loadOnboardingStep({ step: 'groups', topics: ['../x', 'MACRO'] })
    expect(mocks.groups).toHaveBeenCalledWith(['macro'])
    const unknown = await loadOnboardingStep({ step: 'admin' })
    expect(unknown.ok && unknown.data.step).toBe('interests')
  })

  it('answers the questions with the identity that orders the steps (R3-1)', async () => {
    mocks.questions.mockResolvedValue({ ok: true, data: [] })
    mocks.identity.mockResolvedValue('ALIAS')
    expect(await loadOnboardingStep({ step: 'questions' })).toEqual({
      ok: true,
      data: { step: 'questions', questions: [], identity: 'ALIAS' },
    })
    expect(mocks.identity).toHaveBeenCalledWith('u-1')
    mocks.questions.mockResolvedValue({ ok: false })
    expect(await loadOnboardingStep({ step: 'questions' })).toEqual({
      ok: false,
      error: 'api.errors.UNAVAILABLE',
    })
  })

  it('says unavailable when the data fails', async () => {
    expect(await loadOnboardingStep({ step: 'people' })).toEqual({
      ok: false,
      error: 'api.errors.UNAVAILABLE',
    })
  })

  it('asks for a session before asking anything', async () => {
    mocks.viewer.mockResolvedValue(null)
    expect(await loadOnboardingStep({ step: 'interests' })).toEqual({
      ok: false,
      error: 'api.errors.UNAUTHENTICATED',
    })
    expect(mocks.topics).not.toHaveBeenCalled()
  })
})
