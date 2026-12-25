import type { OnboardingQuestion, QuestionAnswers } from '../onboarding.types'

// Which questions show (specs/onboarding R3-3, OB3-05): one with `showIf` shows only when the
// answer to its question is one of its options. In order: a question can only depend on one
// above it, so a condition on a later or hidden question hides it.

export function visibleQuestions(
  questions: readonly OnboardingQuestion[],
  answers: QuestionAnswers,
): OnboardingQuestion[] {
  const shown = new Set<string>()
  return questions.filter((question) => {
    const condition = question.showIf
    const visible =
      condition === null ||
      (shown.has(condition.questionId) &&
        condition.optionIds.includes(answers[condition.questionId] ?? ''))
    if (visible) shown.add(question.id)
    return visible
  })
}

/** The answers that still count: a question that stops showing loses its answer (OB3-05). */
export function keepVisibleAnswers(
  questions: readonly OnboardingQuestion[],
  answers: QuestionAnswers,
): QuestionAnswers {
  const kept: Record<string, string> = {}
  for (const question of visibleQuestions(questions, answers)) {
    const answer = answers[question.id]
    if (answer !== undefined) kept[question.id] = answer
  }
  return kept
}

/** Answer a question and drop the answers it hides. */
export function answerQuestion(
  questions: readonly OnboardingQuestion[],
  answers: QuestionAnswers,
  questionId: string,
  optionId: string,
): QuestionAnswers {
  return keepVisibleAnswers(questions, { ...answers, [questionId]: optionId })
}
