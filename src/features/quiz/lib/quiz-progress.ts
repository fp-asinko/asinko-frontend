import type {
  DimensionComparison,
  QuizDimension,
  QuizProgress,
  QuizQuestion,
  QuizResult,
  QuizScreen,
  QuizSection,
} from '../quiz.types'

// Pure helpers of the quiz (specs/investor-quiz T-03): where to resume and where
// to go. Nothing counts with 50: everything comes from the content and the progress.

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

/**
 * The bar's sections (QZ-05): each run of questions of the same dimension, in the backend's
 * order, with the dimension's name, how many it has, how many answered and whether the shown
 * question is in it. The backend sends them grouped; a dimension that comes back later is a
 * section of its own.
 */
export function quizSections(
  questions: readonly QuizQuestion[],
  dimensions: readonly QuizDimension[],
  answers: Readonly<Record<string, string>>,
  index: number,
): QuizSection[] {
  const sections: QuizSection[] = []
  questions.forEach((question, at) => {
    let section = sections.at(-1)
    if (!section || section.slug !== question.dimension) {
      const name = dimensions.find((each) => each.slug === question.dimension)?.name
      section = { slug: question.dimension, name: name ?? '', size: 0, answered: 0, current: false }
      sections.push(section)
    }
    section.size += 1
    if (answers[question.id]) section.answered += 1
    if (at === index) section.current = true
  })
  return sections
}
