// @vitest-environment node
import { createFormatter, createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import en from '../../../messages/en.json'
import es from '../../../messages/es.json'
import { betMessage, betOf, type ThesisBet } from './bet'

/** The bet in words, as a component says it, in a language. */
function say(bet: ThesisBet, locale: 'en' | 'es' = 'en') {
  const messages = locale === 'en' ? en : es
  const t = createTranslator({ locale, messages, namespace: 'thesisSummary' })
  const format = createFormatter({ locale, timeZone: 'UTC' })
  const [key, values] = betMessage(bet, format)
  return t(key, values)
}

const ETH: ThesisBet = {
  symbol: 'ETH',
  target: { direction: 'above', price: 3773 },
  deadline: '2027-11-04T12:00:00.000Z',
}

describe('a thesis bet in words (P-042, specs/backend-answer-1125 BB-03)', () => {
  it('says the asset, the direction, the price and the deadline, in each language', () => {
    expect(say(ETH)).toBe('$ETH above $3,773 by Nov 4, 2027')
    expect(say({ ...ETH, target: { direction: 'below', price: 2.41 } })).toBe(
      '$ETH below $2.41 by Nov 4, 2027',
    )
    // As the tickets say a price in Spanish: Intl groups only from five digits.
    expect(say(ETH, 'es')).toMatch(/^\$ETH por encima de 3773\sUS\$ antes del 4 nov 2027$/)
  })

  it('says only the deadline without an asset or a target', () => {
    expect(say({ ...ETH, symbol: null })).toBe('A thesis due Nov 4, 2027')
    expect(say({ ...ETH, target: null })).toBe('A thesis due Nov 4, 2027')
  })

  it('takes the bet from a ticket', () => {
    expect(
      betOf({
        asset: { symbol: 'BTC', name: 'Bitcoin', path: '/asset/BTC', logoUrl: null },
        target: { direction: 'below', price: 90000 },
        deadline: ETH.deadline,
      }),
    ).toEqual({
      symbol: 'BTC',
      target: { direction: 'below', price: 90000 },
      deadline: ETH.deadline,
    })
  })
})
