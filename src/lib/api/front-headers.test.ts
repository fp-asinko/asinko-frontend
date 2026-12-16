// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { CLIENT_IP_HEADER, FRONT_KEY_HEADER, frontHeaders } from './front-headers'

const KEY = 'k'.repeat(32)

describe('frontHeaders (specs/rate-limit-ip § 3)', () => {
  it('sends nothing without the key, not even the IP (RL-02)', () => {
    expect(frontHeaders(undefined, '203.0.113.7')).toEqual({})
    expect(frontHeaders('', '203.0.113.7')).toEqual({})
  })

  it('sends the key alone when there is no IP (RL-02)', () => {
    expect(frontHeaders(KEY, undefined)).toEqual({ [FRONT_KEY_HEADER]: KEY })
  })

  it('sends both with the key and an IP (RL-01)', () => {
    expect(frontHeaders(KEY, '203.0.113.7')).toEqual({
      'X-Asinko-Front-Key': KEY,
      'X-Asinko-Client-IP': '203.0.113.7',
    })
    expect(CLIENT_IP_HEADER).toBe('X-Asinko-Client-IP')
  })
})
