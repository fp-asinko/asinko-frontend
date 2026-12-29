// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { MESSAGE_MAX_LENGTH, messageBodySchema } from './message.schema'

describe('messageBodySchema (DM-18)', () => {
  it('accepts from one character to the limit', () => {
    expect(messageBodySchema.safeParse('a').success).toBe(true)
    expect(messageBodySchema.safeParse('a'.repeat(MESSAGE_MAX_LENGTH)).success).toBe(true)
  })

  it('refuses an empty or blank body and one over the limit, with keys', () => {
    expect(messageBodySchema.safeParse('  \n ').error?.issues[0]?.message).toBe(
      'directMessages.composer.empty',
    )
    expect(
      messageBodySchema.safeParse('a'.repeat(MESSAGE_MAX_LENGTH + 1)).error?.issues[0]?.message,
    ).toBe('directMessages.composer.tooLong')
  })
})
