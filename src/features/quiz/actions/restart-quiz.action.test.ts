// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { restartQuiz } from './restart-quiz.action'

const mocks = vi.hoisted(() => ({ viewer: vi.fn(), restart: vi.fn() }))
vi.mock('@/lib/session', () => ({ getViewer: mocks.viewer }))
vi.mock('../lib/quiz-api', () => ({ restartQuizOf: mocks.restart }))

describe('restartQuiz (specs/investor-quiz QZ-12)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.viewer.mockResolvedValue({ id: 'u-1', username: 'ana' })
    mocks.restart.mockResolvedValue({ ok: true, data: undefined })
  })

  it("deletes the session's answers", async () => {
    expect(await restartQuiz()).toEqual({ ok: true, data: null })
    expect(mocks.restart).toHaveBeenCalledWith('u-1')
  })

  it('asks for a session', async () => {
    mocks.viewer.mockResolvedValue(null)
    expect(await restartQuiz()).toEqual({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    expect(mocks.restart).not.toHaveBeenCalled()
  })

  it('says it could not start again when it fails', async () => {
    mocks.restart.mockResolvedValue({ ok: false, kind: 'unexpected', code: 'HTTP', status: 503 })
    expect(await restartQuiz()).toEqual({ ok: false, error: 'quiz.errors.restart' })
    mocks.restart.mockResolvedValue({ ok: false, status: 401 })
    expect(await restartQuiz()).toEqual({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
  })
})
