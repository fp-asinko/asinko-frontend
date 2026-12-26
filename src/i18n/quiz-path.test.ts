// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { quizPath } from './quiz-path'

describe('quizPath (specs/investor-quiz Q4)', () => {
  it('says the page in each language', () => {
    expect(quizPath('en')).toBe('/quiz')
    expect(quizPath('es')).toBe('/cuestionario')
    expect(quizPath('pt')).toBe('/questionario')
  })
})
