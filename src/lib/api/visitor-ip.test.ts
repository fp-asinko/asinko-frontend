// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

const headers = vi.hoisted(() => vi.fn())
vi.mock('next/headers', () => ({ headers }))

import { parseForwardedFor, visitorIp } from './visitor-ip'

describe('parseForwardedFor (specs/rate-limit-ip RL-03)', () => {
  it.each([
    ['203.0.113.7', '203.0.113.7'],
    ['2001:db8::1', '2001:db8::1'],
    ['203.0.113.7, 10.0.0.1, 10.0.0.2', '203.0.113.7'],
    ['  198.51.100.4  ,10.0.0.1', '198.51.100.4'],
  ])('takes the first address of %j', (value, ip) => {
    expect(parseForwardedFor(value)).toBe(ip)
  })

  it.each([
    null,
    undefined,
    '',
    '   ',
    'unknown',
    'example.com',
    '1.2.3.4:5678',
    '999.1.1.1',
    ', 1.2.3.4',
  ])('gives nothing for %j', (value) => {
    expect(parseForwardedFor(value)).toBeUndefined()
  })
})

describe('visitorIp', () => {
  afterEach(() => headers.mockReset())

  it("reads the request's x-forwarded-for", async () => {
    headers.mockResolvedValue(new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }))
    expect(await visitorIp()).toBe('203.0.113.7')
  })

  it('gives nothing without the header', async () => {
    headers.mockResolvedValue(new Headers())
    expect(await visitorIp()).toBeUndefined()
  })

  it('gives nothing outside a request, without throwing (RL-07)', async () => {
    headers.mockRejectedValue(new Error('headers() outside a request scope'))
    expect(await visitorIp()).toBeUndefined()
  })
})
