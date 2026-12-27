import type { QuizPreview, QuizScreen, QuizSection } from '../quiz.types'

/**
 * What the right column's panel shows: the preview, how far the quiz went, each section's progress
 * and on which screen.
 */
export type QuizLive = {
  preview: QuizPreview | null
  answered: number
  total: number
  sections: QuizSection[]
  screen: QuizScreen
}

// The quiz's progress for the panel in the right column (specs/investor-quiz § 5): the column is
// another route (@right), so it cannot share the runner's state. A provider would have to wrap
// the layout, on every page (seo.md); this small store lives only where the quiz is. The runner
// publishes on each change and clears it when it leaves.
let live: QuizLive | null = null
const listeners = new Set<() => void>()

export function publishQuizLive(next: QuizLive | null) {
  live = next
  listeners.forEach((listener) => listener())
}

export function subscribeQuizLive(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function readQuizLive(): QuizLive | null {
  return live
}
