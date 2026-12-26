// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { envSchema } from './env-schema'

const env = vi.hoisted(() => ({
  APP_ENV: 'production' as string,
  QUIZ_ENABLED: undefined as 'true' | 'false' | undefined,
}))
vi.mock('@/env', () => ({ env }))

const { isQuizEnabled, quizEnabledFor } = await import('./quiz-flag')

// QZ-01, QZ-16: the quiz is on where the content is examples, off in production until approved.
describe('quiz flag', () => {
  it.each([
    ['development', undefined, true],
    ['preview', undefined, true],
    ['production', undefined, false],
    ['production', 'true', true],
    ['development', 'false', false],
    ['preview', 'false', false],
  ] as const)('%s with %s is %s', (appEnv, value, expected) => {
    expect(quizEnabledFor(appEnv, value)).toBe(expected)
  })

  it('reads the environment', () => {
    env.APP_ENV = 'production'
    env.QUIZ_ENABLED = undefined
    expect(isQuizEnabled()).toBe(false)
    env.QUIZ_ENABLED = 'true'
    expect(isQuizEnabled()).toBe(true)
  })

  it('accepts only true or false', () => {
    const base = {
      APP_ENV: 'preview',
      API_BASE_URL: 'https://api.example.com',
      NEXT_PUBLIC_SITE_URL: 'https://preview.example.com',
    }
    expect(envSchema.safeParse(base).success).toBe(true)
    expect(envSchema.safeParse({ ...base, QUIZ_ENABLED: 'false' }).success).toBe(true)
    expect(envSchema.safeParse({ ...base, QUIZ_ENABLED: 'yes' }).success).toBe(false)
  })
})
