// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { bugReportSchema, fromPathSchema } from './bug-report.schema'

const VALID = { happened: 'The vote button does nothing' }

describe('bugReportSchema (specs/beta BT-14, BT-19)', () => {
  it('needs what happened, from 10 to 2000 characters, trimmed', () => {
    expect(bugReportSchema.safeParse(VALID).success).toBe(true)
    const short = bugReportSchema.safeParse({ happened: '   too short   ' })
    expect(short.success).toBe(false)
    expect(short.error?.issues[0]?.message).toBe('bugReport.errors.happened')
    expect(bugReportSchema.safeParse({ happened: 'x'.repeat(2001) }).success).toBe(false)
  })

  it('takes what was expected as optional, up to 2000', () => {
    expect(bugReportSchema.parse(VALID).expected).toBe('')
    expect(bugReportSchema.safeParse({ ...VALID, expected: 'x'.repeat(2001) }).success).toBe(false)
  })

  it('takes an email only if it is one, or empty', () => {
    expect(bugReportSchema.parse({ ...VALID, email: '' }).email).toBe('')
    expect(bugReportSchema.parse({ ...VALID, email: 'ana@example.com' }).email).toBe(
      'ana@example.com',
    )
    const wrong = bugReportSchema.safeParse({ ...VALID, email: 'not an email' })
    expect(wrong.error?.issues[0]?.message).toBe('bugReport.errors.email')
  })

  it('keeps the trap field so the action can see it', () => {
    expect(bugReportSchema.parse({ ...VALID, website: 'spam.example' }).website).toBe(
      'spam.example',
    )
  })
})

describe('fromPathSchema (specs/beta BT-18)', () => {
  it('keeps an internal path', () => {
    expect(fromPathSchema.parse('/en/hub/defi')).toBe('/en/hub/defi')
    expect(fromPathSchema.parse('/es/ajustes')).toBe('/es/ajustes')
  })

  it.each([
    'https://evil.example/x',
    '//evil.example',
    '/en/search?q=private',
    '/en/post#comment',
    'en/hub',
    '/en/\nSubject: x',
    '/\\evil',
    `/${'a'.repeat(300)}`,
    42,
  ])('drops %s', (value) => {
    expect(fromPathSchema.parse(value)).toBeUndefined()
  })
})
