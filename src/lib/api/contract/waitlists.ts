import { z } from 'zod'

/**
 * Whether a person is on a waitlist (P-070, proposal, specs/season-tokens-banner): today only
 * `season-tokens`, the "Notify me at launch" of the Home's banner. `PUT` answers the same, always
 * `joined: true`: joining twice is not an error.
 */
export const waitlistStatusSchema = z.object({ joined: z.boolean() })

export type RawWaitlistStatus = z.infer<typeof waitlistStatusSchema>
