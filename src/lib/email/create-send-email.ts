/** One plain-text email (specs/beta BT-20): never HTML written by someone else. */
export type Email = { to: string; subject: string; text: string; replyTo?: string }

export type SendEmailResult = { ok: true } | { ok: false }

/** Why a send failed, for reporting: a status or a cause, never the email's content. */
export type SendFailure = { reason: 'status'; status: number } | { reason: 'network' | 'timeout' }

type Options = {
  /** Without a key nothing leaves: development, CI and previews simulate the send (BT-21). */
  apiKey: string | undefined
  from: string
  fetch?: typeof fetch
  timeoutMs?: number
  onFailure?: (failure: SendFailure) => void
}

const RESEND_EMAILS_URL = 'https://api.resend.com/emails'

/**
 * Sends through Resend's REST API with fetch, without its SDK (specs/beta design § 7,
 * libraries.md criterion 2). Never throws: the caller gets `{ ok }`.
 */
export function createSendEmail({
  apiKey,
  from,
  fetch: fetchImpl,
  timeoutMs = 10_000,
  onFailure,
}: Options) {
  return async function sendEmail(email: Email): Promise<SendEmailResult> {
    if (!apiKey) return { ok: true }
    try {
      // Read when sending, not when created: tests stub the global after import.
      const response = await (fetchImpl ?? globalThis.fetch)(RESEND_EMAILS_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from,
          to: [email.to],
          subject: email.subject,
          text: email.text,
          ...(email.replyTo ? { reply_to: email.replyTo } : {}),
        }),
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (response.ok) return { ok: true }
      onFailure?.({ reason: 'status', status: response.status })
      return { ok: false }
    } catch (error) {
      const timeout = error instanceof DOMException && error.name === 'TimeoutError'
      onFailure?.({ reason: timeout ? 'timeout' : 'network' })
      return { ok: false }
    }
  }
}
