import { z } from 'zod'

export const HAPPENED_MIN = 10
export const TEXT_MAX = 2000
export const FROM_MAX = 300

/**
 * The page someone came from (specs/beta BT-18): only an internal path, starting with one `/`,
 * without query, hash, spaces or backslashes. Anything else is dropped, never rejected.
 */
export const fromPathSchema = z
  .string()
  .max(FROM_MAX)
  .regex(/^\/(?!\/)[^\s?#\\]*$/)
  .optional()
  .catch(undefined)

/** The bug report form (BT-14, BT-19). Messages are translation keys (i18n.md). */
export const bugReportSchema = z.object({
  happened: z
    .string()
    .trim()
    .min(HAPPENED_MIN, { message: 'bugReport.errors.happened' })
    .max(TEXT_MAX, { message: 'bugReport.errors.happened' }),
  expected: z.string().trim().max(TEXT_MAX, { message: 'bugReport.errors.expected' }).default(''),
  // Only asked without a session, to reply; empty is fine.
  email: z
    .union([z.literal(''), z.email({ message: 'bugReport.errors.email' }).max(254)])
    .default(''),
  from: fromPathSchema,
  // The trap (BT-19): invisible to people, filled by bots.
  website: z.string().default(''),
})

export type BugReportInput = z.input<typeof bugReportSchema>
export type BugReport = z.output<typeof bugReportSchema>
