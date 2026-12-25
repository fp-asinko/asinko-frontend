// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { INVALID_ANSWER_KEY } from '../onboarding.constants'
import { saveOnboardingAnswers } from './save-onboarding-answers.action'

const mocks = vi.hoisted(() => ({ viewer: vi.fn(), save: vi.fn() }))
vi.mock('@/lib/session', () => ({ getViewer: mocks.viewer }))
vi.mock('../lib/onboarding-api', () => ({ saveOnboardingAnswersAs: mocks.save }))

const Q1 = '00000000-0000-4000-8000-000000040001'
const Q2 = '00000000-0000-4000-8000-000000040002'
const O1 = '00000000-0000-4000-8000-000000041001'
const answers = [
  { questionId: Q1, optionId: O1 },
  { questionId: Q2, optionId: O1 },
]

describe('saveOnboardingAnswers (specs/onboarding R3-3)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.viewer.mockResolvedValue({ id: 'u-1', username: 'ana' })
    mocks.save.mockResolvedValue({ ok: true, data: { suggestedTopics: ['crypto'] } })
  })

  it("saves with the session's userId, never one sent", async () => {
    expect(await saveOnboardingAnswers({ answers, userId: 'someone-else' })).toEqual({
      ok: true,
      data: null,
    })
    expect(mocks.save).toHaveBeenCalledWith('u-1', answers)
  })

  it('refuses invalid input before anything', async () => {
    for (const raw of [null, { answers: [] }, { answers: [{ questionId: 'x', optionId: O1 }] }]) {
      expect(await saveOnboardingAnswers(raw)).toEqual({ ok: false, error: 'api.errors.INVALID' })
    }
    expect(mocks.viewer).not.toHaveBeenCalled()
  })

  it('asks for a session', async () => {
    mocks.viewer.mockResolvedValue(null)
    expect(await saveOnboardingAnswers({ answers })).toEqual({
      ok: false,
      error: 'api.errors.UNAUTHENTICATED',
    })
    expect(mocks.save).not.toHaveBeenCalled()
  })

  it('puts a refused answer under its question (OB3-06)', async () => {
    mocks.save.mockResolvedValue({ ok: false, code: 'INVALID_ANSWER', index: 1, errorKey: 'x' })
    expect(await saveOnboardingAnswers({ answers })).toEqual({
      ok: false,
      error: INVALID_ANSWER_KEY,
      fieldErrors: { [Q2]: [INVALID_ANSWER_KEY] },
    })
  })

  it('answers any other failure with its key', async () => {
    mocks.save.mockResolvedValue({
      ok: false,
      code: 'INVALID_ANSWER',
      errorKey: 'api.errors.INVALID_ANSWER',
    })
    expect(await saveOnboardingAnswers({ answers })).toEqual({
      ok: false,
      error: 'api.errors.INVALID_ANSWER',
    })
    mocks.save.mockResolvedValue({ ok: false, code: 'HTTP', errorKey: 'api.errors.UNAVAILABLE' })
    expect(await saveOnboardingAnswers({ answers })).toEqual({
      ok: false,
      error: 'api.errors.UNAVAILABLE',
    })
  })
})
