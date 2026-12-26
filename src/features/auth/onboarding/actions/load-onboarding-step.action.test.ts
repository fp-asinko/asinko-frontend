// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadOnboardingStep } from './load-onboarding-step.action'

const mocks = vi.hoisted(() => ({
  viewer: vi.fn(),
  groups: vi.fn(),
  people: vi.fn(),
  questions: vi.fn(),
  identity: vi.fn(),
  quiz: vi.fn(),
}))
vi.mock('@/lib/session', () => ({ getViewer: mocks.viewer }))
vi.mock('../lib/onboarding-api', () => ({
  getGroupSuggestions: mocks.groups,
  getPeopleSuggestions: mocks.people,
  getOnboardingQuestions: mocks.questions,
  getOwnIdentity: mocks.identity,
  getQuizEntryOf: mocks.quiz,
}))

describe('loadOnboardingStep (specs/onboarding R2-3, R3-1)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.viewer.mockResolvedValue({ id: 'u-1', username: 'ana' })
    mocks.questions.mockResolvedValue({ ok: true, data: [] })
    mocks.groups.mockResolvedValue({ ok: true, data: [] })
    mocks.people.mockResolvedValue({ ok: false })
    mocks.identity.mockResolvedValue('ALIAS')
    mocks.quiz.mockResolvedValue(null)
  })

  it('answers each step with its data and the identity that orders the steps', async () => {
    expect(await loadOnboardingStep({ step: 'questions' })).toEqual({
      ok: true,
      data: { step: 'questions', questions: [], quiz: null, identity: 'ALIAS' },
    })
    expect(await loadOnboardingStep({ step: 'groups' })).toEqual({
      ok: true,
      data: { step: 'groups', groups: [], identity: 'ALIAS' },
    })
    expect(mocks.identity).toHaveBeenCalledWith('u-1')
  })

  it("brings the quiz's entry with the questions (specs/investor-quiz QZ-14)", async () => {
    mocks.quiz.mockResolvedValue({ total: 12 })
    const result = await loadOnboardingStep({ step: 'questions' })
    expect(result.ok && result.data.step === 'questions' && result.data.quiz).toEqual({ total: 12 })
    expect(mocks.quiz).toHaveBeenCalledWith('u-1')
  })

  it('checks the step as the page does: an unknown one is the questions', async () => {
    const unknown = await loadOnboardingStep({ step: 'interests' })
    expect(unknown.ok && unknown.data.step).toBe('questions')
  })

  it('says unavailable when the data fails', async () => {
    expect(await loadOnboardingStep({ step: 'people' })).toEqual({
      ok: false,
      error: 'api.errors.UNAVAILABLE',
    })
    mocks.questions.mockResolvedValue({ ok: false })
    expect(await loadOnboardingStep({ step: 'questions' })).toEqual({
      ok: false,
      error: 'api.errors.UNAVAILABLE',
    })
  })

  it('asks for a session before asking anything', async () => {
    mocks.viewer.mockResolvedValue(null)
    expect(await loadOnboardingStep({ step: 'questions' })).toEqual({
      ok: false,
      error: 'api.errors.UNAUTHENTICATED',
    })
    expect(mocks.questions).not.toHaveBeenCalled()
    expect(mocks.identity).not.toHaveBeenCalled()
  })
})
