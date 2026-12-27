// The investor quiz's domain types (specs/investor-quiz § 2). The content and the result are the
// backend's: the UI never has questions or investors of its own.

export type QuizDimension = { slug: string; name: string; leftLabel: string; rightLabel: string }

export type QuizOption = { id: string; text: string }

export type QuizQuestion = { id: string; dimension: string; text: string; options: QuizOption[] }

/** The content in the page's language, the questions in order of `position`. */
export type QuizContent = {
  dimensions: QuizDimension[]
  questions: QuizQuestion[]
  /** How many investors there are to look like: the right column's card (QZ-22). */
  investorCount: number
}

/** How many finished the quiz and who comes out most, with their share (QZ-22, P-075). */
export type QuizStats = { completed: number; top: { name: string; pct: number }[] }

/** From the 5th answer until the last (Q8): how close, and the photo as blurred as it comes. */
export type QuizPreview = { pct: number; blurLevel: number; photoUrl: string | null }

export type QuizRanked = { slug: string; name: string; pct: number }

export type QuizResult = {
  investor: {
    name: string
    description: string
    photoUrl: string | null
    photoLicense: string | null
  }
  pct: number
  /** 0..100 per dimension slug: yours and the investor's. */
  you: Record<string, number>
  investorProfile: Record<string, number>
  ranking: QuizRanked[]
}

export type QuizProgress = {
  answered: number
  total: number
  /** Question id → option id. */
  answers: Record<string, string>
  preview: QuizPreview | null
  result: QuizResult | null
}

/** A dimension of the result: its ends, and where you and the investor are on it. */
export type DimensionComparison = QuizDimension & { you: number; investor: number }

/** A run of questions of one dimension, a segment of the bar (the simulation's sections). */
export type QuizSection = {
  slug: string
  name: string
  size: number
  answered: number
  current: boolean
}

export type QuizScreen = 'cover' | 'question' | 'result'
