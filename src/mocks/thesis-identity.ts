import type { RawThesis } from '@/lib/api/contract'
import { THESES } from './fixtures/theses'
import { userByUsername } from './fixtures/users'
// P-041, P-044, P-045 and P-047 (backend 2026-11-25, specs/thesis-identity): what the backend adds to
// a thesis, as the mocked backend computes it (API_MOCKS=true). Stable per thesis, so a page always
// looks the same.

/** Resolved theses an accuracy needs: below, the backend sends it null (E12, backend 2026-11-25). */
export const MIN_RESOLVED_FOR_ACCURACY = 5

function hashOf(value: string): number {
  let hash = 0
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash
}

/**
 * Where today's price stands between the entry (0) and the target (1): toward it, past it, against
 * it, or none (no market data). From the id, so each case shows in the feed.
 */
const PROGRESS = [0.35, 0.62, 1.08, -0.06, null] as const

/** Today's price, from the thesis's own entry and target; null without them or for one of five. */
export function todayPriceOf(thesis: RawThesis): number | null {
  const { referencePrice: entry, targetPrice: target } = thesis
  if (entry === null || target === null) return null
  const share = PROGRESS[hashOf(thesis.id) % PROGRESS.length] ?? null
  if (share === null) return null
  return Math.round((entry + (target - entry) * share) * 100) / 100
}

/** The author's resolved theses: the fixture's profile, else one under or over the 5 (E12). */
export function resolvedCountOf(creator: NonNullable<RawThesis['creator']>): number {
  const profile = userByUsername(creator.username)
  if (profile) return profile.correctCount + profile.incorrectCount
  const hash = hashOf(creator.id)
  return hash % 4 === 0 ? 1 : MIN_RESOLVED_FOR_ACCURACY + (hash % 30)
}

/**
 * The theses seen, by asset and the date their history starts: where each began and where it is
 * today, so the price history (P-046, asset-prices.ts) ends where the ticket says. In memory; a few
 * hundred at most.
 */
const ANCHORS = new Map<string, { start: number; end: number }>()

const anchorKey = (symbol: string, from: string) => `${symbol.toUpperCase()}|${from}`

/** Where a price history from `from` should start and end, if a thesis was seen there. */
export function anchorOf(symbol: string, from: string) {
  return ANCHORS.get(anchorKey(symbol, from))
}

function remember(thesis: RawThesis, price: number | null) {
  if (!thesis.asset || thesis.referencePrice === null) return
  if (ANCHORS.size > 500) ANCHORS.clear()
  const from = thesis.referencePriceAt ?? thesis.publishedAt
  const end = price ?? thesis.resolutionPrice ?? thesis.referencePrice
  ANCHORS.set(anchorKey(thesis.asset.symbol, from), { start: thesis.referencePrice, end })
}

/**
 * Its order among its author's theses (P-047, specs/thesis-number): the fixtures' by publication;
 * one the fixtures do not have (the backend's, with API_MOCKS=missing), from its id, 1 to 40.
 */
export function sequenceOf(thesis: RawThesis): number {
  const mine = THESES.filter(
    (each) => each.creator?.id && each.creator.id === thesis.creator?.id,
  ).toSorted((a, b) => a.publishedAt.localeCompare(b.publishedAt))
  const index = mine.findIndex((each) => each.id === thesis.id)
  return index >= 0 ? index + 1 : 1 + (hashOf(thesis.id) % 40)
}

/** Today's change of the asset, a few percent either way, from the thesis's id. */
function changeOf(thesis: RawThesis): number {
  return ((hashOf(thesis.id) % 900) - 450) / 100
}

/**
 * A thesis with today's price, its author's count and its number, as the backend sends them. The
 * accuracy goes null under 5 resolved theses, as the backend does (E12).
 */
export function withIdentity(thesis: RawThesis): RawThesis {
  const price = todayPriceOf(thesis)
  remember(thesis, price)
  const resolvedCount = thesis.creator ? resolvedCountOf(thesis.creator) : 0
  return {
    ...thesis,
    asset: thesis.asset && {
      ...thesis.asset,
      price,
      priceChangePct: price === null ? null : changeOf(thesis),
      priceUpdatedAt: price === null ? null : new Date(Date.now() - 60_000).toISOString(),
      // One in seven a stale price, to show its date (TI-06).
      priceStale: hashOf(thesis.id) % 7 === 0,
    },
    creator: thesis.creator && {
      ...thesis.creator,
      resolvedCount,
      accuracyRate:
        resolvedCount < MIN_RESOLVED_FOR_ACCURACY ? null : (thesis.creator.accuracyRate ?? null),
    },
    authorSequence: thesis.creatorType === 'SYSTEM' ? null : sequenceOf(thesis),
  }
}
