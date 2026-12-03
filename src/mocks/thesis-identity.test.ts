// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { thesisSchema } from '@/lib/api/contract'
import { THESES } from './fixtures/theses'
import {
  MIN_RESOLVED_FOR_ACCURACY,
  resolvedCountOf,
  sequenceOf,
  todayPriceOf,
  withIdentity,
} from './thesis-identity'

const OPEN = THESES.find((each) => each.state === 'OPEN' && each.targetPrice !== null)!

describe('thesis identity mock (specs/thesis-identity, P-044, P-045, backend 2026-11-25)', () => {
  it('adds today’s price and the author’s count, in the contract’s shape', () => {
    const thesis = withIdentity(OPEN)
    expect(thesisSchema.parse(thesis)).toBeTruthy()
    expect(thesis.creator?.resolvedCount).toBeTypeOf('number')
    expect(thesis.asset).toHaveProperty('price')
  })

  it('shows each case across the fixtures: toward, past, against and none', () => {
    const shares = THESES.filter((each) => each.referencePrice && each.targetPrice).map((each) => {
      const price = todayPriceOf(each)
      return price === null
        ? null
        : (price - each.referencePrice!) / (each.targetPrice! - each.referencePrice!)
    })
    expect(shares.some((each) => each !== null && each > 0 && each < 1)).toBe(true)
    expect(shares.some((each) => each !== null && each >= 1)).toBe(true)
    expect(shares.some((each) => each !== null && each < 0)).toBe(true)
    expect(shares).toContain(null)
  })

  it('numbers a fixture’s theses by publication among its author’s, from 1 (P-047)', () => {
    const marias = THESES.filter((each) => each.creator?.username === 'maria').toSorted((a, b) =>
      a.publishedAt.localeCompare(b.publishedAt),
    )
    expect(marias.map(sequenceOf)).toEqual(marias.map((_, index) => index + 1))
    expect(withIdentity(marias[0]!).authorSequence).toBe(1)
    // One the fixtures do not have: 1 to 40.
    expect(sequenceOf({ ...OPEN, id: 'real-thesis' })).toBeGreaterThanOrEqual(1)
  })

  it('has no price without an entry or a target', () => {
    expect(todayPriceOf({ ...OPEN, targetPrice: null })).toBeNull()
    expect(todayPriceOf({ ...OPEN, referencePrice: null })).toBeNull()
  })

  it('counts a fixture’s resolved theses, and some unknown authors under five', () => {
    expect(resolvedCountOf(OPEN.creator!)).toBeGreaterThanOrEqual(0)
    const counts = Array.from({ length: 12 }, (_, n) =>
      resolvedCountOf({ ...OPEN.creator!, username: `nobody${n}`, id: `id-${n}` }),
    )
    expect(counts.some((each) => each < MIN_RESOLVED_FOR_ACCURACY)).toBe(true)
    expect(counts.some((each) => each >= MIN_RESOLVED_FOR_ACCURACY)).toBe(true)
  })

  it('sends the accuracy null under five resolved theses, as the backend (E12)', () => {
    const few = {
      ...OPEN,
      creator: { ...OPEN.creator!, username: 'nobody', id: 'id-0', accuracyRate: 0.9 },
    }
    // Unknown authors: some under five, some over (the test above), each with what it deserves.
    const unknown = Array.from({ length: 12 }, (_, n) =>
      withIdentity({ ...few, creator: { ...few.creator, username: `nobody${n}`, id: `id-${n}` } }),
    )
    const rates = unknown.map((each) => ({
      few: each.creator!.resolvedCount < MIN_RESOLVED_FOR_ACCURACY,
      rate: each.creator!.accuracyRate,
    }))
    expect(rates.filter((each) => each.few).every((each) => each.rate === null)).toBe(true)
    expect(rates.filter((each) => !each.few).every((each) => each.rate === 0.9)).toBe(true)
  })

  it('has no number in a system thesis (P-047)', () => {
    expect(withIdentity({ ...OPEN, creatorType: 'SYSTEM' }).authorSequence).toBeNull()
  })
})
