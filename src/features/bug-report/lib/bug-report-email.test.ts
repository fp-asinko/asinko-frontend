// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { bugReportEmail, cleanUserAgent } from './bug-report-email'

const BASE = {
  happened: 'The vote button does nothing',
  expected: 'The count goes up',
  from: '/en/hub/defi',
  version: '0.4.0',
  locale: 'en',
  userAgent: 'Mozilla/5.0 Test',
}

describe('bugReportEmail (specs/beta BT-15)', () => {
  it('says the version and the page in the subject, and everything in plain text', () => {
    const { subject, text } = bugReportEmail(BASE)
    expect(subject).toBe('Bug report — Asinko beta 0.4.0 — /en/hub/defi')
    expect(text).toBe(
      [
        'What happened?',
        'The vote button does nothing',
        '',
        'What did you expect?',
        'The count goes up',
        '',
        '---',
        'Page: /en/hub/defi',
        'Version: 0.4.0',
        'Language: en',
        'Browser: Mozilla/5.0 Test',
      ].join('\n'),
    )
  })

  it('adds the username with a session, and a dash when nothing was expected', () => {
    const { text } = bugReportEmail({ ...BASE, expected: '', username: 'federicopiva' })
    expect(text).toContain('What did you expect?\n—\n')
    expect(text.endsWith('User: @federicopiva')).toBe(true)
  })

  it('leaves the page out of the subject when unknown', () => {
    const { subject, text } = bugReportEmail({ ...BASE, from: undefined })
    expect(subject).toBe('Bug report — Asinko beta 0.4.0')
    expect(text).toContain('Page: unknown')
  })
})

describe('cleanUserAgent', () => {
  it('keeps one line of at most 300 characters', () => {
    expect(cleanUserAgent('a\r\nb')).toBe('a b')
    expect(cleanUserAgent('x'.repeat(400))).toHaveLength(300)
    expect(cleanUserAgent(null)).toBe('unknown')
  })
})
