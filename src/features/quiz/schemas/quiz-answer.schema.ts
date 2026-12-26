import { z } from 'zod'

/** One answer of the quiz (D-04): the ids of the question and of the chosen option. */
export const quizAnswerSchema = z.object({ questionId: z.uuid(), optionId: z.uuid() })

export type QuizAnswerInput = z.infer<typeof quizAnswerSchema>
