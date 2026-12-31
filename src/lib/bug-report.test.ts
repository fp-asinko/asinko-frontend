// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { bugReportHref } from './bug-report'

const report = {
  subject: 'Bug report — Asinko beta 0.4.0',
  happened: 'What happened?',
  expected: 'What did you expect?',
  path: '/en/hub/defi',
  version: '0.4.0',
  locale: 'en',
  userAgent: 'Mozilla/5.0 (Test)',
}

function parse(href: string) {
  const url = new URL(href)
  return {
    to: url.pathname,
    subject: url.searchParams.get('subject'),
    body: url.searchParams.get('body') ?? '',
  }
}

describe('bugReportHref (specs/beta BT-12 to BT-14)', () => {
  it('writes to the team with the subject and the two questions', () => {
    const mail = parse(bugReportHref(report))
    expect(mail.to).toBe('dev@asinko.com')
    expect(mail.subject).toBe('Bug report — Asinko beta 0.4.0')
    expect(mail.body.startsWith('What happened?\n\n\nWhat did you expect?')).toBe(true)
  })

  it('adds the details in English below a line', () => {
    const { body } = parse(bugReportHref({ ...report, happened: '¿Qué pasó?', locale: 'es' }))
    expect(body).toContain('¿Qué pasó?')
    expect(body).toContain(
      '---\nPage: /en/hub/defi\nVersion: 0.4.0\nLanguage: es\nBrowser: Mozilla/5.0 (Test)',
    )
  })

  it('keeps only the path, never the query or the hash', () => {
    const { body } = parse(bugReportHref({ ...report, path: '/en/search?q=secret#top' }))
    expect(body).toContain('Page: /en/search\n')
    expect(body).not.toContain('secret')
  })

  it('encodes what would break the link', () => {
    const href = bugReportHref({ ...report, subject: 'a&b=c #1' })
    expect(parse(href).subject).toBe('a&b=c #1')
    expect(href).not.toContain(' ')
  })
})
