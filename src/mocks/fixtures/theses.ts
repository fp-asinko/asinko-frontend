import type { RawThesis } from '@/lib/api/contract'
import { assetBySymbol } from './assets'
import { communitySummary } from './communities'
import { daysAgo, MOCK_NOW, mockId } from './ids'
import { summary, userByUsername } from './users'

// Theses for the profile's "Theses" tab (specs/profile-track-record PT-12). One of each state, and
// enough of @maria's to page (20 a page). The profiles' counters count all of a person's theses in
// the backend; these are a sample, so they do not add up to them.

type Seed = {
  author: string
  /** An asset's symbol, or null for a qualitative thesis (no target). */
  asset: string | null
  claim: string
  state: RawThesis['state']
  direction?: 'ABOVE' | 'BELOW' | 'EQUALS'
  target?: number
  conviction?: RawThesis['conviction']
  /**
   * Days to the deadline: negative, already past. An open thesis counts them from today's date,
   * the rest from the fixtures' clock (see deadlineOf).
   */
  deadlineIn: number
  publishedDaysAgo: number
  resolutionPrice?: number
  cancellationReason?: string
}

/** What the backend adds to a thesis's asset (P-041, P-044), before the mock computes it. */
export const IDENTITY_BASE = {
  logoUrl: null,
  price: null,
  priceChangePct: null,
  priceUpdatedAt: null,
  priceStale: false,
} as const

/**
 * An open thesis's deadline counts from today's date, not from MOCK_NOW: the ticket and the chart
 * compare it with the real clock, and from MOCK_NOW it passed as real time went by and an open
 * thesis looked overdue (e2e, 2026-12-24: the ticket lost its "· in N days"). A closed one keeps
 * the fixtures' clock, so its dates never change between runs.
 */
function deadlineOf(seed: Seed): string {
  if (seed.state !== 'OPEN') return daysAgo(-seed.deadlineIn)
  return new Date(Date.now() + seed.deadlineIn * 24 * 60 * 60 * 1000).toISOString()
}

function thesis(n: number, seed: Seed): RawThesis {
  const author = userByUsername(seed.author)
  if (!author) throw new Error(`No mock user ${seed.author}`)
  const asset = seed.asset ? assetBySymbol(seed.asset) : null
  const community = communitySummary(seed.asset ?? seed.author)
  const resolved = ['CORRECT', 'INCORRECT', 'DISPUTED'].includes(seed.state)
  return {
    id: mockId(9, n),
    communityId: community.id,
    community,
    // P-041: the asset's logo, which the mock's assets do not have. Today's price and the author's
    // count are the mocked backend's (thesis-identity.ts, withIdentity).
    asset: asset
      ? { ...IDENTITY_BASE, id: asset.id, symbol: asset.symbol, name: asset.name }
      : null,
    claim: seed.claim,
    reasoning: 'Flows, positioning and the macro calendar all point the same way.',
    conviction: seed.conviction ?? 'MEDIUM',
    deadline: deadlineOf(seed),
    referencePrice: asset?.price ?? null,
    referencePriceAt: asset ? daysAgo(seed.publishedDaysAgo) : null,
    targetPrice: asset ? (seed.target ?? null) : null,
    targetDirection: asset ? (seed.direction ?? 'ABOVE') : null,
    state: seed.state,
    resolvedAt: resolved ? daysAgo(-seed.deadlineIn) : null,
    resolutionPrice: resolved ? (seed.resolutionPrice ?? null) : null,
    resolutionSource: resolved ? 'AUTOMATIC' : null,
    cancelledAt: seed.state === 'CANCELLED' ? daysAgo(seed.publishedDaysAgo - 1) : null,
    cancellationReason: seed.cancellationReason ?? null,
    disclaimerAcceptedAt: daysAgo(seed.publishedDaysAgo),
    creator: { ...summary(seed.author), resolvedCount: 0 },
    creatorType: 'USER',
    authorSequence: null,
    agreement: null,
    score: 40 - n,
    viewerVote: null,
    argumentCounts: { pro: 3, contra: 1 },
    canCancel: false,
    publishedAt: daysAgo(seed.publishedDaysAgo),
    createdAt: daysAgo(seed.publishedDaysAgo),
  }
}

const MARIA: Seed[] = [
  {
    author: 'maria',
    asset: 'BTC',
    claim: 'BTC will close above $150K before December 2026',
    state: 'OPEN',
    target: 150000,
    conviction: 'HIGH',
    deadlineIn: 84,
    publishedDaysAgo: 2,
  },
  {
    author: 'maria',
    asset: 'ETH',
    claim: 'ETH/BTC bottoms this quarter: ETH above $4,000 by November',
    state: 'OPEN',
    target: 4000,
    deadlineIn: 40,
    publishedDaysAgo: 6,
  },
  {
    author: 'maria',
    asset: 'SOL',
    claim: 'SOL holds above $150 through the October unlocks',
    state: 'CORRECT',
    target: 150,
    conviction: 'EXTREME',
    deadlineIn: -3,
    publishedDaysAgo: 30,
    resolutionPrice: 182.47,
  },
  {
    author: 'maria',
    asset: 'XRP',
    claim: 'XRP drops below $2 after the ETF delay',
    state: 'INCORRECT',
    direction: 'BELOW',
    target: 2,
    conviction: 'LOW',
    deadlineIn: -8,
    publishedDaysAgo: 40,
    resolutionPrice: 2.41,
  },
  {
    author: 'maria',
    asset: 'BTC',
    claim: 'BTC dominance above 60% by the end of September',
    state: 'DISPUTED',
    target: 60,
    deadlineIn: -7,
    publishedDaysAgo: 50,
    resolutionPrice: 59.8,
  },
  {
    author: 'maria',
    asset: 'ETH',
    claim: 'ETH flips $3,000 into support before the merge anniversary',
    state: 'EXPIRED',
    target: 3000,
    deadlineIn: -20,
    publishedDaysAgo: 60,
  },
  {
    author: 'maria',
    asset: null,
    claim: 'The Fed cuts twice more before the year ends',
    state: 'CANCELLED',
    deadlineIn: 70,
    publishedDaysAgo: 9,
    cancellationReason: 'Posted twice by mistake.',
  },
  // Older, resolved: enough to page.
  ...Array.from({ length: 17 }, (_, index): Seed => {
    const right = index % 3 !== 2
    return {
      author: 'maria',
      asset: index % 2 === 0 ? 'BTC' : 'ETH',
      claim: `${index % 2 === 0 ? 'BTC' : 'ETH'} weekly close call #${17 - index}`,
      state: right ? 'CORRECT' : 'INCORRECT',
      target: index % 2 === 0 ? 90000 + index * 1000 : 3000 + index * 50,
      deadlineIn: -30 - index * 7,
      publishedDaysAgo: 70 + index * 7,
      resolutionPrice: index % 2 === 0 ? 95000 + index * 500 : 3100 + index * 40,
    }
  }),
]

const FEDERICO: Seed[] = [
  {
    author: 'federico',
    asset: 'BTC',
    claim: 'BTC retests $90K before any new high',
    state: 'OPEN',
    direction: 'BELOW',
    target: 90000,
    conviction: 'MEDIUM',
    deadlineIn: 30,
    publishedDaysAgo: 1,
  },
  {
    author: 'federico',
    asset: 'ETH',
    claim: 'ETH above $3,200 after the Fed decision',
    state: 'CORRECT',
    target: 3200,
    conviction: 'HIGH',
    deadlineIn: -2,
    publishedDaysAgo: 14,
    resolutionPrice: 3420.55,
  },
]

/**
 * @demo's, all resolved (PO, 2026-11-09: to see correct and incorrect theses with one's own user):
 * crypto with a group of its own in the mocks, above and below their targets. Published over two months
 * ago, so the feeds do not carry them (feedTheses): on the profile's tab and their pages. Its
 * profile's counters match them (fixtures/users.ts). One to cancel is written in its test
 * (specs/thesis-detail).
 */
const DEMO: Seed[] = [
  {
    author: 'demo',
    asset: 'AVAX',
    claim: 'AVAX closes above $30 as subnets go live',
    state: 'CORRECT',
    target: 30,
    conviction: 'HIGH',
    deadlineIn: -5,
    publishedDaysAgo: 70,
    resolutionPrice: 34.21,
  },
  {
    author: 'demo',
    asset: 'BTC',
    claim: 'BTC holds above $95K through the halving anniversary',
    state: 'CORRECT',
    target: 95000,
    conviction: 'EXTREME',
    deadlineIn: -12,
    publishedDaysAgo: 90,
    resolutionPrice: 97430.12,
  },
  {
    author: 'demo',
    asset: 'ETH',
    claim: 'ETH drops below $3,000 before the next upgrade',
    state: 'INCORRECT',
    direction: 'BELOW',
    target: 3000,
    conviction: 'MEDIUM',
    deadlineIn: -20,
    publishedDaysAgo: 100,
    resolutionPrice: 3420.55,
  },
  {
    author: 'demo',
    asset: 'LINK',
    claim: 'LINK reclaims $15 on the back of oracle demand',
    state: 'CORRECT',
    target: 15,
    conviction: 'LOW',
    deadlineIn: -26,
    publishedDaysAgo: 110,
    resolutionPrice: 18.93,
  },
  {
    author: 'demo',
    asset: 'XRP',
    claim: 'XRP reaches $3 this cycle',
    state: 'INCORRECT',
    target: 3,
    conviction: 'HIGH',
    deadlineIn: -35,
    publishedDaysAgo: 130,
    resolutionPrice: 2.4113,
  },
  {
    author: 'demo',
    asset: 'SOL',
    claim: 'SOL stays below $200 until the next unlock',
    state: 'CORRECT',
    direction: 'BELOW',
    target: 200,
    conviction: 'MEDIUM',
    deadlineIn: -45,
    publishedDaysAgo: 150,
    resolutionPrice: 182.47,
  },
]

/**
 * Open past its deadline, not resolved yet: the worker has not run since (specs/thesis-resolution-vote
 * RV-01). Its deadline counts from today, so it is always yesterday. Published over two months ago,
 * like @demo's, so the feeds do not carry it: on its page and its author's tab.
 */
const WAITING: Seed[] = [
  {
    author: 'federico',
    asset: 'SOL',
    claim: 'SOL above $250 before the year ends',
    state: 'OPEN',
    target: 250,
    conviction: 'MEDIUM',
    deadlineIn: -1,
    publishedDaysAgo: 75,
  },
]

// @demo's and the waiting one go last: the others keep their ids (e2e links to /thesis/…9001).
export const THESES: RawThesis[] = [...MARIA, ...FEDERICO, ...DEMO, ...WAITING].map((seed, index) =>
  thesis(index + 1, seed),
)

/** The seeded ones, apart from those written with mocks (they go first in THESES). */
const SEEDED = new Set(THESES.map((each) => each.id))

/**
 * The theses the feeds carry (specs/thesis-detail TD-20): the seeded ones of the last two months,
 * one of each state, read on each request (cancelling one shows). Not the ones written with mocks:
 * an e2e that publishes one would move every feed's first card. The older ones only page the
 * profile's tab.
 */
export function feedTheses(): RawThesis[] {
  // From the fixtures' clock, not today's: against Date.now() they aged out of the feeds as
  // real time passed (e2e, 2026-11-29: one thesis of five).
  const since = MOCK_NOW - 61 * 24 * 60 * 60 * 1000
  return THESES.filter((each) => SEEDED.has(each.id) && Date.parse(each.publishedAt) >= since)
}

export function thesisById(id: string): RawThesis | undefined {
  return THESES.find((each) => each.id === id)
}

/** A person's theses, the newest first (E12). */
export function thesesBy(userId: string): RawThesis[] {
  return THESES.filter((each) => each.creator?.id === userId).sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
  )
}
