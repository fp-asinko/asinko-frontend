import type { Locale } from './routing'

/**
 * The investor quiz, by locale (specs/investor-quiz Q4): /en/quiz, /es/cuestionario,
 * /pt/questionario. Three folders draw it, as Settings (settings-path.ts). Here and not in a
 * feature: the onboarding's hint and "Complete your profile" link to it.
 */
export const QUIZ_SEGMENT = {
  en: 'quiz',
  es: 'cuestionario',
  pt: 'questionario',
} as const satisfies Record<Locale, string>

export type QuizSegment = (typeof QUIZ_SEGMENT)[Locale]

/** A path without the locale: the localized Link adds it. */
export function quizPath(locale: Locale): string {
  return `/${QUIZ_SEGMENT[locale]}`
}
