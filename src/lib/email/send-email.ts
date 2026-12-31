import 'server-only'
import * as Sentry from '@sentry/nextjs'
import { env } from '@/env'
import { createSendEmail } from './create-send-email'

export type { Email, SendEmailResult } from './create-send-email'

/**
 * The app's email sender (specs/beta § 7). A failure is reported with its status or cause only:
 * never the subject, the text or anyone's address.
 */
export const sendEmail = createSendEmail({
  apiKey: env.RESEND_API_KEY,
  from: env.BUG_REPORT_FROM,
  onFailure: (failure) => {
    Sentry.captureException(new Error(`Email ${failure.reason}`), {
      tags: {
        service: 'resend',
        ...(failure.reason === 'status' ? { status: failure.status } : {}),
      },
    })
  },
})
