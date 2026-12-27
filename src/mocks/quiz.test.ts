// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import {
  quizContentSchema,
  quizDimensionSchema,
  quizInvestorSchema,
  quizProgressSchema,
  quizQuestionSchema,
  quizStatsSchema,
} from '@/lib/api/contract'
import {
  mockQuizContent,
  mockQuizProgress,
  mockQuizStats,
  QUIZ_TOTAL,
  quizOptionId,
  quizQuestionId,
  resetMockQuiz,
  saveMockQuizAnswers,
} from './quiz'

// The investor quiz (specs/investor-quiz T-01): the simulation's content and each person's
// answers, scored with the backend's formula (§ 5.6). QZ-19, QZ-21.
const ME = 'quiz-test-user'
const answer = (n: number, o: number) => ({
  questionId: quizQuestionId(n),
  optionId: quizOptionId(n, o),
})
const save = (answers: unknown[], userId = ME, caller: string | null = ME) =>
  saveMockQuizAnswers(userId, { answers }, caller)
const progress = (body: unknown) => quizProgressSchema.parse(body)
/** Answers questions `from`..`to` with option `o` (from 1; the questions of their own have 4). */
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
    expect(english.questions).toHaveLength(50)
    expect(english.dimensions).toHaveLength(5)
    expect(english.investors).toHaveLength(10)
    // The question in Spanish in every language, as `dev`; the scale in the page's language.
    expect(english.questions[0]?.text).toBe(
      'Cuando compro algo, pienso en tenerlo años, no semanas.',
    )
    expect(english.questions[0]?.options[0]?.text).toBe('Not me at all')
    expect(english.dimensions[0]).toEqual({
      slug: 'horizon',
      name: 'Your horizon',
      leftLabel: 'Short term',
      rightLabel: 'Long term',
    })
    expect(mockQuizContent(undefined).questions[0]?.options[4]?.text).toBe('Totalmente yo')
    expect(mockQuizContent('pt').questions[0]?.options[4]?.text).toBe('Totalmente eu')
    // A question with options of its own keeps them, in Spanish.
    expect(english.questions[2]?.options.map((each) => each.text)).toEqual([
      'Vendo y tomo la ganancia',
      'Vendo una parte',
      'La dejo: compré por otra cosa',
      'Compro más si la idea sigue en pie',
    ])
    // Ten per dimension, in its order.
    expect(english.questions[10]?.dimension).toBe('risk')
    expect(english.questions[49]?.dimension).toBe('novelty')
  })

  it('keeps the same ids in every language, in order of position', () => {
    const ids = (locale: string) => mockQuizContent(locale).questions.map((each) => each.id)
    expect(ids('en')).toEqual(ids('es'))
    expect(ids('pt')).toEqual(ids('es'))
    expect(mockQuizContent('es').questions.map((each) => each.position)).toEqual(
      Array.from({ length: 50 }, (_, i) => i + 1),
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
    expect(progress(save(range(1, 4, 4)).body).preview).toBeNull()
    const preview = progress(save([answer(5, 4)]).body).preview
    expect(preview).not.toBeNull()
    expect(preview?.photoUrl).toBeNull()
    // The most blurred photo until a quarter of the answers.
    expect(preview?.blurLevel).toBe(0)
    // The best match with 5 of 50 is below the whole number: × (0.75 + 0.25 × 5 / 50).
    expect(preview?.pct).toBeLessThan(97)
  })

  it('scores a reversed question the other way, and an option of its own by its worth', () => {
    save(range(1, 50, 1))
    // Question 3's third option, "La dejo: compré por otra cosa", is worth 0.8.
    const done = progress(save([answer(3, 3)]).body)
    // Horizon: questions 1-10 with the first option, worth 0 but 1 in the reversed 2, 4, 8 and
    // 10, plus 0.8 in question 3: 4.8 / 10 → 48.
    expect(done.result?.you.horizon).toBe(48)
  })

  it('gives the result with every question answered, and no preview', () => {
    const done = progress(save(range(1, 50, 4)).body)
    expect(done.answered).toBe(50)
    expect(done.preview).toBeNull()
    expect(done.result?.investor.name).toBeTruthy()
    expect(Object.keys(done.result?.you ?? {})).toEqual([
      'horizon',
      'risk',
      'crowd',
      'lens',
      'novelty',
    ])
    expect(done.result?.ranking).toHaveLength(5)
    expect(done.result?.ranking[0]).toEqual({
      slug: done.result?.investor.slug,
      name: done.result?.investor.name,
      pct: done.result?.pct,
    })
  })

  it('keeps the similarity between 40 and 97', () => {
    const done = progress(save(range(1, 50, 1)).body)
    for (const each of done.result?.ranking ?? []) {
      expect(each.pct).toBeGreaterThanOrEqual(40)
      expect(each.pct).toBeLessThanOrEqual(97)
    }
  })

  it('starts again with DELETE (204)', () => {
    save(range(1, 50, 3))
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

describe('quiz stats mock (P-075)', () => {
  it('counts the made-up 1,240 plus who finished here, with the investors that come out most', () => {
    const before = quizStatsSchema.parse(mockQuizStats().body)
    expect(before.top.map((each) => each.name)).toEqual([
      'Warren Buffett',
      'Jeppe Kirk Bonde',
      'Satoshi Nakamoto',
    ])
    save(range(1, 50, 2))
    expect(quizStatsSchema.parse(mockQuizStats().body).completed).toBe(before.completed + 1)
  })
})
