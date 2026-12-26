// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { quizMinutes } from './quiz-length'

describe('quizMinutes (specs/investor-quiz QZ-03)', () => {
  it('counts about 12 seconds per question, rounded up, at least 1', () => {
    expect(quizMinutes(50)).toBe(10)
    expect(quizMinutes(12)).toBe(3)
    expect(quizMinutes(1)).toBe(1)
    expect(quizMinutes(0)).toBe(1)
  })
})
