import type { RawCommunity, RawCommunitySummary } from '@/lib/api/contract'
import { assetBySymbol } from './assets'
import { daysAgo, mockId } from './ids'
import { PROFILES, userByUsername } from './users'

type Seed = Pick<RawCommunity, 'slug' | 'name' | 'description' | 'type' | 'memberCount'> &
  Partial<RawCommunity>

function community(n: number, seed: Seed): RawCommunity {
  return {
    id: mockId(2, n),
    slugChangedAt: null,
    avatarUrl: null,
    bannerUrl: null,
    assetId: null,
    mainUrl: null,
    rules: null,
    createdByProfileId: null,
    createdAt: daysAgo(200 - n * 10),
    viewerMembership: null,
    viewerIsFavorite: null,
    // P-023 (proposal): a community's tags; a personal channel has none.
    tags: seed.type === 'PERSONAL_CHANNEL' ? [] : ['Analysis', 'News', 'Question', 'Discussion'],
    ...seed,
  }
}

/** An asset community's slug, as the backend makes it (P-048 rule, answer of 2026-11-25). */
export function assetCommunitySlug(symbol: string) {
  return symbol.toLowerCase().replaceAll('/', '').replaceAll('.', '-')
}

function assetCommunity(n: number, symbol: string, memberCount: number, description: string) {
  const asset = assetBySymbol(symbol)
  return community(n, {
    // As the backend since 2026-11-25: the symbol in lower case, without `/` and with `-` for `.`
    // (BTC → btc, BRK.B → brk-b), and named by its mention ($BTC).
    slug: assetCommunitySlug(symbol),
    name: `$${symbol}`,
    description,
    type: 'SYSTEM_ASSET',
    assetId: asset?.id ?? null,
    memberCount,
  })
}

// The demo user is a member of btc, eth, sol, link, avax, xrp, defi and latam, and moderates trading-on-chain
// (drives the Following feed and the "Your interests" column).
export const COMMUNITIES: RawCommunity[] = [
  {
    ...assetCommunity(
      1,
      'BTC',
      48210,
      'All things Bitcoin: on-chain, cycles, ETFs and the halving.',
    ),
    viewerMembership: 'MEMBER',
    // An asset marked as a favorite, to see its star in the column (specs/favorites).
    viewerIsFavorite: true,
    mainUrl: 'https://bitcoin.org',
  },
  {
    ...assetCommunity(2, 'ETH', 31540, 'Ethereum, L2s, staking and the roadmap.'),
    viewerMembership: 'MEMBER',
  },
  {
    ...assetCommunity(3, 'SOL', 15320, 'Solana: memecoins, DePIN and speed.'),
    viewerMembership: 'MEMBER',
  },
  {
    ...assetCommunity(9, 'LINK', 6420, 'Chainlink: oracles, CCIP and staking.'),
    viewerMembership: 'MEMBER',
  },
  {
    ...assetCommunity(10, 'AVAX', 5180, 'Avalanche: subnets and institutional RWAs.'),
    viewerMembership: 'MEMBER',
  },
  {
    ...assetCommunity(11, 'XRP', 8930, 'XRP: payments, the ledger and the ETF race.'),
    viewerMembership: 'MEMBER',
  },
  {
    ...community(4, {
      slug: 'defi',
      name: 'DeFi',
      description: 'Protocols, yields and risks of decentralized finance.',
      type: 'SYSTEM_CATEGORY',
      memberCount: 12880,
      rules: '1. No shilling your own tokens.\n2. Cite the source of on-chain data.',
    }),
    viewerMembership: 'MEMBER',
  },
  community(5, {
    slug: 'macro',
    name: 'Macro',
    description: 'Rates, global liquidity and how they move crypto.',
    type: 'SYSTEM_CATEGORY',
    memberCount: 9640,
  }),
  community(6, {
    slug: 'memecoins',
    name: 'Memecoins',
    description: 'DOGE, frogs and dogs with hats. Enter at your own risk.',
    type: 'SYSTEM_CATEGORY',
    memberCount: 22150,
  }),
  {
    ...community(7, {
      slug: 'latam',
      name: 'LATAM',
      description: 'Crypto in Latin America: regulation, adoption and local exchanges.',
      type: 'SYSTEM_GEO',
      memberCount: 7310,
      // A group without tags: "Add tag" shows disabled (specs/drafts-tags DT-08).
      tags: [],
    }),
    viewerMembership: 'MEMBER',
  },
  community(8, {
    slug: 'trading-on-chain',
    name: 'Trading on-chain',
    description: 'Flows of wallets, exchanges and whales.',
    type: 'USER_PUBLIC',
    memberCount: 1204,
    createdByProfileId: userByUsername('maria')?.id ?? null,
    rules: 'Data or it did not happen. No paid signals.',
    // The demo user moderates it (shows the MOD label).
    viewerMembership: 'MODERATOR',
  }),
]

/**
 * The personal channel of each profile (E02: slug = username), owned by its user. The demo viewer
 * is a member of the channels of the people it follows (isFollowedByViewer). Kept out of
 * COMMUNITIES so the column and the feed keep their lists; found by slug for /user pages.
 */
export const PERSONAL_CHANNELS: RawCommunity[] = PROFILES.map((profile, index) =>
  community(100 + index, {
    slug: profile.username,
    name: profile.username,
    description: null,
    type: 'PERSONAL_CHANNEL',
    memberCount: profile.followerCount,
    createdByProfileId: profile.id,
    rules:
      profile.username === 'federico'
        ? 'Data first. No paid signals. Argue the thesis, not the person.'
        : null,
    viewerMembership:
      profile.username === 'demo'
        ? 'PRINCIPAL_MODERATOR'
        : profile.isFollowedByViewer
          ? 'MEMBER'
          : null,
    // A person marked as a favorite, to see the star in the column (specs/favorites).
    viewerIsFavorite: profile.isFollowedByViewer ? profile.username === 'maria' : null,
  }),
)

/**
 * The personal channel of a profile created in this process (POST /users, specs/auth): the
 * backend creates it with the profile, so the new account has a page.
 */
export function addPersonalChannel(profile: { id: string; username: string }) {
  PERSONAL_CHANNELS.push(
    community(100 + PERSONAL_CHANNELS.length, {
      slug: profile.username,
      name: profile.username,
      description: null,
      type: 'PERSONAL_CHANNEL',
      memberCount: 0,
      createdByProfileId: profile.id,
      rules: null,
    }),
  )
}

/**
 * A community by its slug, case-insensitively as the backend since 2026-12-23 (P-068): `groupone`
 * finds `GroupOne`, which answers with its own case. An asset's old one (BTC, before 2026-11-25)
 * still finds it, as the backend answers it with its new slug.
 */
export function communityBySlug(slug: string) {
  const lower = slug.toLowerCase()
  return (
    COMMUNITIES.find((each) => each.slug.toLowerCase() === lower) ??
    PERSONAL_CHANNELS.find((each) => each.slug.toLowerCase() === lower) ??
    COMMUNITIES.find(
      (each) => each.type === 'SYSTEM_ASSET' && each.slug === assetCommunitySlug(slug),
    )
  )
}

/** The community summary every piece of content carries (P-004). */
export function communitySummary(slug: string): RawCommunitySummary {
  const community = communityBySlug(slug)
  if (!community) throw new Error(`Unknown mock community ${slug}`)
  const { id, name, type, avatarUrl, viewerMembership } = community
  return { id, slug: community.slug, name, type, avatarUrl, viewerMembership }
}

export function communityById(id: string) {
  return (
    COMMUNITIES.find((each) => each.id === id) ?? PERSONAL_CHANNELS.find((each) => each.id === id)
  )
}
