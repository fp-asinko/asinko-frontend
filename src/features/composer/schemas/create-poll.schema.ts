import { z } from 'zod'

/**
 * A poll's limits (specs/poll-create PL-03 to PL-05). The question's and an option's are the
 * backend's (POST /polls, E03; `VarChar(120)` for an option, Q6); the description's is proposed
 * (P-067, Q9).
 */
export const POLL_LIMITS = {
  question: 300,
  description: 2000,
  label: 120,
  minOptions: 2,
  maxOptions: 6,
} as const

/**
 * Whether the form offers the poll's description (PL-05). Off until the backend keeps it (P-067):
 * today it ignores the field, and what someone wrote would be lost. The card and the page show it
 * when a poll brings one. PO, 2026-12-25.
 */
export const POLL_DESCRIPTION_ENABLED = false

/** How long a poll stays open, in days (PL-06, Q2): every poll closes. */
export const POLL_DURATIONS = [1, 3, 7, 14, 30] as const
export type PollDuration = (typeof POLL_DURATIONS)[number]
export const DEFAULT_POLL_DURATION: PollDuration = 7

/** Two labels are the same option when they only differ in case or in the spaces at their ends. */
const sameLabel = (label: string) => label.trim().toLocaleLowerCase()

const pollOptionSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, { message: 'composer.poll.errors.optionRequired' })
    .max(POLL_LIMITS.label, { message: 'composer.poll.errors.optionTooLong' }),
})

/**
 * A new poll (PL-02 to PL-06): the same schema helps in the editor and decides in the Server Action.
 * Messages are translation keys (i18n.md). A repeated option is marked on the repeated one, not the
 * first. When it closes is a number of days: the action turns it into a date with the server's
 * clock, never the browser's.
 */
export const createPollSchema = z
  .object({
    communityId: z.uuid({ message: 'composer.errors.community' }),
    question: z
      .string()
      .trim()
      .min(1, { message: 'composer.poll.errors.questionRequired' })
      .max(POLL_LIMITS.question, { message: 'composer.poll.errors.questionTooLong' }),
    /** The poll's context, Markdown (Q9, PL-05). Optional: blank is none, and none is not sent. */
    description: z
      .string()
      .trim()
      .max(POLL_LIMITS.description, { message: 'composer.poll.errors.descriptionTooLong' })
      .optional()
      .transform((description) => description || undefined),
    options: z
      .array(pollOptionSchema)
      .min(POLL_LIMITS.minOptions, { message: 'composer.poll.errors.optionsMin' })
      .max(POLL_LIMITS.maxOptions, { message: 'composer.poll.errors.optionsMax' }),
    durationDays: z.union(
      POLL_DURATIONS.map((days) => z.literal(days)),
      {
        message: 'composer.poll.errors.duration',
      },
    ),
  })
  .superRefine((poll, ctx) => {
    const seen = new Set<string>()
    poll.options.forEach((option, index) => {
      const key = sameLabel(option.label)
      if (!key) return
      if (seen.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['options', index, 'label'],
          message: 'composer.poll.errors.optionRepeated',
        })
      }
      seen.add(key)
    })
  })

/** What the form holds: the description as typed, '' included. */
export type CreatePollForm = z.input<typeof createPollSchema>
/** What the action sends on (before its date and fixed settings). */
export type CreatePollInput = z.output<typeof createPollSchema>
