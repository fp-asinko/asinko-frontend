// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

const { env, captureException } = vi.hoisted(() => ({
  env: { RESEND_API_KEY: 'test-key', BUG_REPORT_FROM: 'Asinko beta <dev@asinko.com>' },
  captureException: vi.fn(),
}))
vi.mock('@/env', () => ({ env }))
vi.mock('@sentry/nextjs', () => ({ captureException }))

import { sendEmail } from './send-email'

afterEach(() => vi.unstubAllGlobals())

describe('sendEmail (specs/beta § 7)', () => {
  it('reports a failed send to Sentry with its status, never the email', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 500 })),
    )

    const result = await sendEmail({ to: 'dev@asinko.com', subject: 'Secret', text: 'Private' })

    expect(result).toEqual({ ok: false })
    const [error, context] = captureException.mock.calls[0] as [Error, { tags: object }]
    expect(error.message).toBe('Email status')
    expect(context.tags).toEqual({ service: 'resend', status: 500 })
    expect(JSON.stringify(captureException.mock.calls)).not.toMatch(/Secret|Private|dev@asinko/)
  })
})
