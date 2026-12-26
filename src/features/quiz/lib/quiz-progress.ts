import type {
  DimensionComparison,
  QuizDimension,
  QuizProgress,
  QuizQuestion,
  QuizResult,
  QuizScreen,
} from '../quiz.types'

// Pure helpers of the quiz (specs/investor-quiz T-03): where to resume, where to go next, how long
// it takes. Nothing counts with 50: everything comes from the content and the progress.

/** Seconds per question for "about N minutes" (QZ-03): 50 questions are 10 minutes. */
export const SECONDS_PER_QUESTION = 12

/** "About N minutes" for `total` questions, rounded up; at least 1. */
export function quizMinutes(total: number): number {
  return Math.max(1, Math.ceil((total * SECONDS_PER_QUESTION) / 60))
}

/** The first screen (QZ-04): the result if finished, a question if started, else the cover. */
export function initialScreen(progress: Pick<QuizProgress, 'answered' | 'result'>): QuizScreen {
  if (progress.result) return 'result'
  return progress.answered > 0 ? 'question' : 'cover'
}

/** The first question without an answer, in order; the last one when every one has its answer. */
export function resumeIndex(
  questions: readonly QuizQuestion[],
  answers: Readonly<Record<string, string>>,
): number {
  const index = questions.findIndex((each) => !answers[each.id])
  return index >= 0 ? index : Math.max(0, questions.length - 1)
}

/**
 * Where to go after answering `current` (QZ-06): the next question without an answer, after it in
 * order and then from the start. Null when none is left.
 */
export function nextIndex(
  questions: readonly QuizQuestion[],
  answers: Readonly<Record<string, string>>,
  current: number,
): number | null {
  for (let step = 1; step <= questions.length; step++) {
    const index = (current + step) % questions.length
    const question = questions[index]
    if (question && !answers[question.id]) return index
  }
  return null
}

/**
 * The result's dimensions in the content's order (QZ-11), with their names. One missing in your
 * values or in the investor's is not shown.
 */
export function compareDimensions(
  dimensions: readonly QuizDimension[],
  result: Pick<QuizResult, 'you' | 'investorProfile'>,
): DimensionComparison[] {
  return dimensions.flatMap((each) => {
    const you = result.you[each.slug]
    const investor = result.investorProfile[each.slug]
    return you === undefined || investor === undefined ? [] : [{ ...each, you, investor }]
  })
}
