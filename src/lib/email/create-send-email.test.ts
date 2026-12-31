// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { createSendEmail } from './create-send-email'

const EMAIL = { to: 'dev@asinko.com', subject: 'Bug report', text: 'It broke' }

function fakeFetch(response: Response | Error) {
  return vi.fn(async () => {
    if (response instanceof Error) throw response
    return response
  })
}

describe('createSendEmail (specs/beta BT-20, BT-21)', () => {
  it('posts a plain-text email to Resend with the key as Bearer', async () => {
    const fetch = fakeFetch(new Response('{}', { status: 200 }))
    const send = createSendEmail({
      apiKey: 'test-key',
      from: 'Asinko beta <dev@asinko.com>',
      fetch,
    })

    expect(await send({ ...EMAIL, replyTo: 'someone@example.com' })).toEqual({ ok: true })
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.resend.com/emails')
    expect(init.method).toBe('POST')
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer test-key')
    expect(JSON.parse(init.body as string)).toEqual({
      from: 'Asinko beta <dev@asinko.com>',
      to: ['dev@asinko.com'],
      subject: 'Bug report',
      text: 'It broke',
      reply_to: 'someone@example.com',
    })
  })

  it('leaves reply_to out when nobody to answer', async () => {
    const fetch = fakeFetch(new Response('{}', { status: 200 }))
    await createSendEmail({ apiKey: 'test-key', from: 'x <dev@asinko.com>', fetch })(EMAIL)
    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(JSON.parse(init.body as string)).not.toHaveProperty('reply_to')
  })

  it('simulates the send without a key: nothing leaves (BT-21)', async () => {
    const fetch = fakeFetch(new Response('{}', { status: 200 }))
    const send = createSendEmail({ apiKey: undefined, from: 'x <dev@asinko.com>', fetch })
    expect(await send(EMAIL)).toEqual({ ok: true })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('fails on an error status and reports only the status', async () => {
    const onFailure = vi.fn()
    const fetch = fakeFetch(new Response('{"message":"bad"}', { status: 422 }))
    const send = createSendEmail({
      apiKey: 'test-key',
      from: 'x <dev@asinko.com>',
      fetch,
      onFailure,
    })
    expect(await send(EMAIL)).toEqual({ ok: false })
    expect(onFailure).toHaveBeenCalledWith({ reason: 'status', status: 422 })
  })

  it('fails on a network error or a timeout, without throwing', async () => {
    const onFailure = vi.fn()
    const network = createSendEmail({
      apiKey: 'test-key',
      from: 'x <dev@asinko.com>',
      fetch: fakeFetch(new TypeError('fetch failed')),
      onFailure,
    })
    expect(await network(EMAIL)).toEqual({ ok: false })
    expect(onFailure).toHaveBeenLastCalledWith({ reason: 'network' })

    const timeout = createSendEmail({
      apiKey: 'test-key',
      from: 'x <dev@asinko.com>',
      fetch: fakeFetch(new DOMException('timed out', 'TimeoutError')),
      onFailure,
    })
    expect(await timeout(EMAIL)).toEqual({ ok: false })
    expect(onFailure).toHaveBeenLastCalledWith({ reason: 'timeout' })
  })
})
