// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { saveQuizAnswer } from './save-quiz-answer.action'

const mocks = vi.hoisted(() => ({ viewer: vi.fn(), save: vi.fn() }))
vi.mock('@/lib/session', () => ({ getViewer: mocks.viewer }))
vi.mock('../lib/quiz-api', () => ({ saveQuizAnswerAs: mocks.save }))

const answer = {
  questionId: '00000000-0000-4000-8000-000000050001',
  optionId: '00000000-0000-4000-8000-000000051001',
}
const progress = { answered: 1, total: 12, answers: {}, preview: null, result: null }

describe('saveQuizAnswer (specs/investor-quiz QZ-06)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.viewer.mockResolvedValue({ id: 'u-1', username: 'ana' })
    mocks.save.mockResolvedValue({ ok: true, data: progress })
  })

  it("saves with the session's userId, never one sent, and answers the progress", async () => {
    expect(await saveQuizAnswer({ ...answer, userId: 'someone-else' })).toEqual({
      ok: true,
      data: progress,
    })
    expect(mocks.save).toHaveBeenCalledWith('u-1', answer)
  })

  it('refuses invalid input before anything', async () => {
    for (const raw of [null, {}, { ...answer, optionId: 'x' }, { questionId: answer.questionId }]) {
      expect(await saveQuizAnswer(raw)).toEqual({ ok: false, error: 'api.errors.INVALID' })
    }
    expect(mocks.viewer).not.toHaveBeenCalled()
  })

  it('asks for a session, also when it expired (401)', async () => {
    mocks.viewer.mockResolvedValue(null)
    expect(await saveQuizAnswer(answer)).toEqual({
      ok: false,
      error: 'api.errors.UNAUTHENTICATED',
    })
    expect(mocks.save).not.toHaveBeenCalled()
    mocks.viewer.mockResolvedValue({ id: 'u-1', username: 'ana' })
    mocks.save.mockResolvedValue({ ok: false, status: 401, errorKey: 'x' })
    expect(await saveQuizAnswer(answer)).toEqual({
      ok: false,
      error: 'api.errors.UNAUTHENTICATED',
    })
  })

  it.each([
    ['422 INVALID_ANSWER', { ok: false, status: 422, code: 'INVALID_ANSWER', errorKey: 'x' }],
    ['a network error', { ok: false, kind: 'unexpected', code: 'NETWORK', errorKey: 'y' }],
  ])('says it could not save on %s', async (_case, failure) => {
    mocks.save.mockResolvedValue(failure)
    expect(await saveQuizAnswer(answer)).toEqual({ ok: false, error: 'quiz.errors.save' })
  })
})
