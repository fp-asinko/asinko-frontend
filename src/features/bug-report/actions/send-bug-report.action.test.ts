// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { sendBugReport } from './send-bug-report.action'

const deps = vi.hoisted(() => ({
  getViewer: vi.fn(),
  sendEmail: vi.fn(),
  userAgent: 'Mozilla/5.0 Test' as string | null,
}))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('@/lib/email/send-email', () => ({ sendEmail: deps.sendEmail }))
vi.mock('@/lib/app-version', () => ({ APP_VERSION: '0.4.0' }))
vi.mock('next-intl/server', () => ({ getLocale: async () => 'es' }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers(deps.userAgent ? { 'user-agent': deps.userAgent } : {}),
}))

const REPORT = {
  happened: 'The vote button does nothing',
  expected: 'The count goes up',
  email: 'ana@example.com',
  from: '/es/hub/defi',
  website: '',
}

beforeEach(() => {
  vi.clearAllMocks()
  deps.getViewer.mockResolvedValue(null)
  deps.sendEmail.mockResolvedValue({ ok: true })
  deps.userAgent = 'Mozilla/5.0 Test'
})

describe('sendBugReport (specs/beta BT-15 to BT-19)', () => {
  it('emails dev@asinko.com, replying to the guest who left an email', async () => {
    expect(await sendBugReport(REPORT)).toEqual({ ok: true, data: null })
    const email = deps.sendEmail.mock.calls[0]?.[0]
    expect(email.to).toBe('dev@asinko.com')
    expect(email.replyTo).toBe('ana@example.com')
    expect(email.subject).toBe('Bug report — Asinko beta 0.4.0 — /es/hub/defi')
    // The version, the language and the browser come from the server.
    expect(email.text).toContain('Version: 0.4.0\nLanguage: es\nBrowser: Mozilla/5.0 Test')
    expect(email.text).not.toContain('User:')
  })

  it('with a session, the username comes from it and the form email is ignored', async () => {
    deps.getViewer.mockResolvedValue({ id: 'u1', username: 'maria' })
    await sendBugReport({ ...REPORT, username: 'someone-else' })
    const email = deps.sendEmail.mock.calls[0]?.[0]
    expect(email.text).toContain('User: @maria')
    expect(email.text).not.toContain('someone-else')
    expect(email.replyTo).toBeUndefined()
  })

  it('returns field errors and sends nothing when the input is invalid', async () => {
    const result = await sendBugReport({ ...REPORT, happened: 'short', email: 'nope' })
    expect(result).toMatchObject({ ok: false, error: 'bugReport.errors.invalid' })
    expect(result.ok ? null : result.fieldErrors).toEqual({
      happened: ['bugReport.errors.happened'],
      email: ['bugReport.errors.email'],
    })
    expect(await sendBugReport(null)).toMatchObject({ ok: false })
    expect(deps.sendEmail).not.toHaveBeenCalled()
  })

  it('answers as sent and sends nothing when the trap is filled (BT-19)', async () => {
    expect(await sendBugReport({ ...REPORT, website: 'spam.example' })).toEqual({
      ok: true,
      data: null,
    })
    expect(deps.sendEmail).not.toHaveBeenCalled()
  })

  it('drops a page that is not an internal path (BT-18)', async () => {
    await sendBugReport({ ...REPORT, from: 'https://evil.example' })
    const email = deps.sendEmail.mock.calls[0]?.[0]
    expect(email.subject).toBe('Bug report — Asinko beta 0.4.0')
    expect(email.text).toContain('Page: unknown')
  })

  it('says it could not send when the email fails (BT-17)', async () => {
    deps.sendEmail.mockResolvedValue({ ok: false })
    deps.userAgent = null
    expect(await sendBugReport(REPORT)).toEqual({ ok: false, error: 'bugReport.errors.send' })
  })
})
