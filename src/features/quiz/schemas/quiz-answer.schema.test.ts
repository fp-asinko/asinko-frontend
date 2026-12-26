// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { quizAnswerSchema } from './quiz-answer.schema'

const id = '00000000-0000-4000-8000-000000050001'

describe('quizAnswerSchema', () => {
  it('takes the two ids as UUIDs and drops anything else', () => {
    expect(quizAnswerSchema.parse({ questionId: id, optionId: id, userId: 'x' })).toEqual({
      questionId: id,
      optionId: id,
    })
    expect(quizAnswerSchema.safeParse({ questionId: id, optionId: 'nope' }).success).toBe(false)
    expect(quizAnswerSchema.safeParse({ questionId: id }).success).toBe(false)
  })
})
