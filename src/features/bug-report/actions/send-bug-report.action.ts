'use server'

import { z } from 'zod'
import { headers } from 'next/headers'
import { getLocale } from 'next-intl/server'
import { APP_VERSION } from '@/lib/app-version'
import { sendEmail } from '@/lib/email/send-email'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { BUG_REPORT_TO, bugReportEmail, cleanUserAgent } from '../lib/bug-report-email'
import { bugReportSchema } from '../schemas/bug-report.schema'

/**
 * Sends a bug report to dev@asinko.com (specs/beta BT-15). A public endpoint (security.md § 5):
 * validates everything, and the version, the language, the browser and the username come from the
 * server, never from the form.
 */
export async function sendBugReport(raw: unknown): Promise<ActionResult<null>> {
  const parsed = bugReportSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      error: 'bugReport.errors.invalid',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    }
  }
  const report = parsed.data
  // A bot filled the trap: it looks sent, and nothing leaves (BT-19).
  if (report.website) return { ok: true, data: null }

  const [viewer, locale, requestHeaders] = await Promise.all([getViewer(), getLocale(), headers()])
  const email = bugReportEmail({
    happened: report.happened,
    expected: report.expected,
    from: report.from,
    version: APP_VERSION,
    locale,
    userAgent: cleanUserAgent(requestHeaders.get('user-agent')),
    username: viewer?.username,
  })
  // With a session the team answers by username: the form's email only counts without one.
  const replyTo = !viewer && report.email ? report.email : undefined

  const sent = await sendEmail({ to: BUG_REPORT_TO, ...email, replyTo })
  return sent.ok ? { ok: true, data: null } : { ok: false, error: 'bugReport.errors.send' }
}
