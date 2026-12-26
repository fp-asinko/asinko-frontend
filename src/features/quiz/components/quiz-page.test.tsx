// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  enabled: true,
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
  permanentRedirect: vi.fn(),
  redirect: vi.fn(),
  state: 'guest' as string,
}))
vi.mock('@/lib/quiz-flag', () => ({ isQuizEnabled: () => mocks.enabled }))
vi.mock('next/navigation', () => ({ notFound: mocks.notFound }))
vi.mock('@/i18n/navigation', () => ({
  permanentRedirect: mocks.permanentRedirect,
  redirect: mocks.redirect,
}))
vi.mock('@/lib/session', () => ({
  getAccountState: async () => mocks.state,
  getViewer: async () => null,
}))
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }))
vi.mock('./quiz-view', () => ({ QuizView: () => null }))
vi.mock('next-intl/server', () => ({
  getTranslations: async () => (key: string) => key,
}))

const { checkQuizSegment, QuizPage, quizMetadata } = await import('./quiz-page')

beforeEach(() => {
  vi.clearAllMocks()
  mocks.enabled = true
})

describe('the quiz page (specs/investor-quiz QZ-01, QZ-02)', () => {
  it('does not exist with the flag off', () => {
    mocks.enabled = false
    expect(() => checkQuizSegment('quiz', 'en')).toThrow('NEXT_NOT_FOUND')
    expect(mocks.permanentRedirect).not.toHaveBeenCalled()
  })

  it("passes the locale's word and redirects another one", () => {
    checkQuizSegment('cuestionario', 'es')
    expect(mocks.permanentRedirect).not.toHaveBeenCalled()
    checkQuizSegment('quiz', 'es')
    expect(mocks.permanentRedirect).toHaveBeenCalledWith({ href: '/cuestionario', locale: 'es' })
  })

  it('sends a guest to log in and back, and an account without a username to welcome', async () => {
    mocks.state = 'guest'
    await QuizPage({ locale: 'pt' })
    expect(mocks.redirect).toHaveBeenCalledWith({
      href: { pathname: '/login', query: { next: '/pt/questionario' } },
      locale: 'pt',
    })
    mocks.state = 'needs-profile'
    await QuizPage({ locale: 'en' })
    expect(mocks.redirect).toHaveBeenLastCalledWith({
      href: { pathname: '/welcome', query: { next: '/en/quiz' } },
      locale: 'en',
    })
  })

  it('is never indexed', async () => {
    expect(await quizMetadata('en')).toEqual({
      title: 'metaTitle',
      robots: { index: false, follow: false },
    })
  })
})
