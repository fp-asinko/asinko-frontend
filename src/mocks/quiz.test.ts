// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import {
  quizContentSchema,
  quizDimensionSchema,
  quizInvestorSchema,
  quizProgressSchema,
  quizQuestionSchema,
} from '@/lib/api/contract'
import {
  mockQuizContent,
  mockQuizProgress,
  QUIZ_TOTAL,
  quizOptionId,
  quizQuestionId,
  resetMockQuiz,
  saveMockQuizAnswers,
} from './quiz'

// The investor quiz (specs/investor-quiz T-01): the example content of `dev` and each person's
// answers, scored with the backend's formula (§ 5.6). QZ-19, QZ-21.
const ME = 'quiz-test-user'
const answer = (n: number, o: number) => ({
  questionId: quizQuestionId(n),
  optionId: quizOptionId(n, o),
})
const save = (answers: unknown[], userId = ME, caller: string | null = ME) =>
  saveMockQuizAnswers(userId, { answers }, caller)
const progress = (body: unknown) => quizProgressSchema.parse(body)
/** Answers questions `from`..`to` with option `o` (1 = strongly disagree, 5 = strongly agree). */
const range = (from: number, to: number, o: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => answer(from + i, o))

beforeEach(() => {
  resetMockQuiz(ME, ME)
})

describe('quiz content mock', () => {
  it('answers the content in the asked language, with the contract shape', () => {
    for (const locale of ['es', 'en', 'pt', undefined]) {
      const content = quizContentSchema.parse(mockQuizContent(locale))
      expect(content.dimensions.every((each) => quizDimensionSchema.safeParse(each).success)).toBe(
        true,
      )
      expect(content.questions.every((each) => quizQuestionSchema.safeParse(each).success)).toBe(
        true,
      )
      expect(content.investors.every((each) => quizInvestorSchema.safeParse(each).success)).toBe(
        true,
      )
    }
    const english = mockQuizContent('en')
    expect(english.questions).toHaveLength(12)
    expect(english.questions[0]?.text).toBe('[example] Una caída del 30% no me haría vender.')
    expect(english.questions[0]?.options[0]?.text).toBe('[example] Strongly disagree')
    expect(english.dimensions[0]).toEqual({
      slug: 'risk',
      name: '[example] Risk',
      leftLabel: '[example] Cautious',
      rightLabel: '[example] Bold',
    })
    expect(mockQuizContent(undefined).questions[0]?.text).toMatch(/^\[ejemplo\] /)
    expect(mockQuizContent('pt').questions[0]?.options[4]?.text).toBe(
      '[exemplo] Concordo totalmente',
    )
  })

  it('keeps the same ids in every language, in order of position', () => {
    const ids = (locale: string) => mockQuizContent(locale).questions.map((each) => each.id)
    expect(ids('en')).toEqual(ids('es'))
    expect(ids('pt')).toEqual(ids('es'))
    expect(mockQuizContent('es').questions.map((each) => each.position)).toEqual(
      Array.from({ length: 12 }, (_, i) => i + 1),
    )
  })
})

describe('quiz progress mock', () => {
  it('starts empty, without preview or result', () => {
    const response = mockQuizProgress(ME, ME)
    expect(response.status).toBe(200)
    expect(progress(response.body)).toEqual({
      answered: 0,
      total: QUIZ_TOTAL,
      answers: [],
      preview: null,
      result: null,
    })
  })

  it('adds and changes answers without dropping the rest', () => {
    save([answer(1, 1), answer(2, 2)])
    const changed = progress(save([answer(1, 5)]).body)
    expect(changed.answered).toBe(2)
    expect(changed.answers).toContainEqual(answer(1, 5))
    expect(changed.answers).toContainEqual(answer(2, 2))
  })

  it('shows a preview from the 5th answer, shrunk by what is missing', () => {
    expect(progress(save(range(1, 4, 5)).body).preview).toBeNull()
    const preview = progress(save([answer(5, 5)]).body).preview
    expect(preview).not.toBeNull()
    expect(preview?.photoUrl).toBeNull()
    expect(preview?.blurLevel).toBe(1)
    // The best match with 5 of 12 is below the whole number: × (0.75 + 0.25 × 5 / 12).
    expect(preview?.pct).toBeLessThan(97)
  })

  it('gives the result with every question answered, and no preview', () => {
    // Bold, long term, growth and concentrated: the visionary.
    const done = progress(save(range(1, 12, 5)).body)
    expect(done.answered).toBe(12)
    expect(done.preview).toBeNull()
    expect(done.result?.investor.slug).toBe('ejemplo-visionario')
    expect(done.result?.you).toEqual({ risk: 100, horizon: 100, style: 100, conviction: 100 })
    // 100 − ((10 + 20 + 5 + 10) / 4) × 1.2 = 86.5 → 87.
    expect(done.result?.pct).toBe(87)
    expect(done.result?.ranking).toHaveLength(4)
    expect(done.result?.ranking[0]).toEqual({
      slug: 'ejemplo-visionario',
      name: '[ejemplo] El Visionario',
      pct: 87,
    })
  })

  it('keeps the similarity between 40 and 97', () => {
    const done = progress(save(range(1, 12, 1)).body)
    for (const each of done.result?.ranking ?? []) {
      expect(each.pct).toBeGreaterThanOrEqual(40)
      expect(each.pct).toBeLessThanOrEqual(97)
    }
  })

  it('starts again with DELETE (204)', () => {
    save(range(1, 12, 3))
    expect(resetMockQuiz(ME, ME)).toEqual({ status: 204 })
    expect(progress(mockQuizProgress(ME, ME).body).answered).toBe(0)
  })
})

describe('quiz mock errors', () => {
  it.each([
    [
      'an option of another question',
      [answer(1, 1), { ...answer(2, 1), optionId: quizOptionId(3, 1) }],
      1,
    ],
    ['an unknown question', [{ questionId: 'nope', optionId: quizOptionId(1, 1) }], 0],
    ['an answer without ids', [answer(1, 1), {}], 1],
  ])('refuses %s with INVALID_ANSWER and its index, saving nothing', (_case, answers, index) => {
    const response = save(answers)
    expect(response).toEqual({
      status: 422,
      body: { error: { code: 'INVALID_ANSWER', message: 'mock', index } },
    })
    expect(progress(mockQuizProgress(ME, ME).body).answered).toBe(0)
  })

  it('refuses no answers with VALIDATION_ERROR', () => {
    expect(save([]).status).toBe(422)
    expect(saveMockQuizAnswers(ME, {}, ME).status).toBe(422)
  })

  it('answers 401 without a session and 403 for another person', () => {
    expect(mockQuizProgress(ME, null).status).toBe(401)
    expect(save([answer(1, 1)], ME, null).status).toBe(401)
    expect(resetMockQuiz(ME, null).status).toBe(401)
    expect(mockQuizProgress(ME, 'someone-else').status).toBe(403)
    expect(save([answer(1, 1)], ME, 'someone-else').status).toBe(403)
  })
})
