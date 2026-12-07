// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parsePrefix } from './prefix'

describe('parsePrefix (specs/search SR-09)', () => {
  it('narrows $ to assets, # to groups and @ to people, without the prefix', () => {
    expect(parsePrefix('$aapl')).toEqual({ scope: 'asset', q: 'aapl' })
    expect(parsePrefix('#defi')).toEqual({ scope: 'community', q: 'defi' })
    expect(parsePrefix(' @ maria ')).toEqual({ scope: 'user', q: 'maria' })
  })

  it('answers a prefix alone with an empty q', () => {
    expect(parsePrefix('$')).toEqual({ scope: 'asset', q: '' })
  })

  it('leaves text without a prefix as it is, and a symbol later in the text too', () => {
    expect(parsePrefix(' bitcoin ')).toEqual({ scope: null, q: 'bitcoin' })
    expect(parsePrefix('buy $btc')).toEqual({ scope: null, q: 'buy $btc' })
  })
})
