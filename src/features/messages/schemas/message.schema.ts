import { z } from 'zod'

/** The contract's limit (E07: 1 to 2000 characters). */
export const MESSAGE_MAX_LENGTH = 2000

/** A message to send (DM-18): not empty once trimmed, at most 2000. Errors are keys (i18n.md). */
export const messageBodySchema = z
  .string()
  .max(MESSAGE_MAX_LENGTH, { message: 'directMessages.composer.tooLong' })
  .refine((value) => value.trim().length > 0, { message: 'directMessages.composer.empty' })
