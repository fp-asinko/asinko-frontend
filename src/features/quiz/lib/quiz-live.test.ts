// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { publishQuizLive, readQuizLive, subscribeQuizLive } from './quiz-live'

describe('quiz live store', () => {
  it('tells its listeners what the runner publishes, until they leave', () => {
    const listener = vi.fn()
    const leave = subscribeQuizLive(listener)
    const live = {
      preview: null,
      answered: 2,
      total: 12,
      ranking: null,
      screen: 'question' as const,
    }
    publishQuizLive(live)
    expect(readQuizLive()).toBe(live)
    expect(listener).toHaveBeenCalledOnce()
    leave()
    publishQuizLive(null)
    expect(readQuizLive()).toBeNull()
    expect(listener).toHaveBeenCalledOnce()
  })
})
