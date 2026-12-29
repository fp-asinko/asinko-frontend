// @vitest-environment node
import { createFormatter } from 'next-intl'
import { describe, expect, it } from 'vitest'
import {
  assetShareMarket,
  communityShareDescription,
  cutText,
  membersStat,
  profileShareDescription,
  profileShareStats,
  shareCount,
} from './share-card-data'

const format = createFormatter({ locale: 'en' })
const m = {
  stat: (key: string, count: number) =>
    ({
      accuracy: 'accuracy',
      resolved: count === 1 ? 'thesis resolved' : 'theses resolved',
      followers: count === 1 ? 'follower' : 'followers',
      members: count === 1 ? 'member' : 'members',
    })[key]!,
  noResolved: 'No resolved theses yet',
  accuracy: (rate: string) => `${rate} accuracy`,
}

const profile = {
  accuracyRate: 0.74,
  correctCount: 100,
  incorrectCount: 56,
  followerCount: 12_400,
  headline: 'On-chain analyst',
  bio: 'If it is not on the blockchain, it did not happen.',
}

describe('share card data (specs/share-cards SC-02, SC-15, SC-17, SC-18)', () => {
  it('counts as the feed: in full below 10,000, compact above', () => {
    expect(shareCount(format, 9640)).toBe('9,640')
    expect(shareCount(format, 12_400)).toBe('12.4K')
  })

  it('cuts text at a word with an ellipsis, and drops an empty one', () => {
    expect(cutText('  Rates   and liquidity ', 40)).toBe('Rates and liquidity')
    expect(cutText('Rates, global liquidity and how they move crypto', 30)).toBe(
      'Rates, global liquidity and…',
    )
    expect(cutText('   ', 10)).toBeNull()
    expect(cutText(null, 10)).toBeNull()
  })

  it('gives a profile its accuracy, theses resolved and followers', () => {
    expect(profileShareStats(profile, format, m)).toEqual({
      stats: [
        { value: '74%', label: 'accuracy' },
        { value: '156', label: 'theses resolved' },
        { value: '12.4K', label: 'followers' },
      ],
      note: null,
    })
  })

  it('says so when a profile has no resolved theses, and keeps its followers', () => {
    expect(
      profileShareStats(
        { ...profile, accuracyRate: null, correctCount: 0, incorrectCount: 0, followerCount: 1 },
        format,
        m,
      ),
    ).toEqual({ stats: [{ value: '1', label: 'follower' }], note: 'No resolved theses yet' })
  })

  it('writes a profile’s text as its card: the numbers, then its headline or bio', () => {
    expect(profileShareDescription(profile, format, m)).toBe(
      '74% accuracy · 156 theses resolved · 12.4K followers. On-chain analyst',
    )
    expect(
      profileShareDescription(
        { ...profile, accuracyRate: null, correctCount: 0, incorrectCount: 0, headline: null },
        format,
        m,
      ),
    ).toBe(
      'No resolved theses yet · 12.4K followers. If it is not on the blockchain, it did not happen.',
    )
    expect(profileShareDescription({ ...profile, headline: null, bio: null }, format, m)).toBe(
      '74% accuracy · 156 theses resolved · 12.4K followers',
    )
  })

  it('formats an asset’s price and change as its page, with the sign', () => {
    const market = { price: 97430.12, changePct: 2.14, stale: false, updatedAt: null }
    expect(assetShareMarket({ ...market, currency: 'USD' }, format)).toEqual({
      price: '$97,430.12',
      change: '+2.14%',
      direction: 'up',
    })
    expect(
      assetShareMarket({ ...market, price: 1.0832, changePct: -0.5, currency: null }, format),
    ).toEqual({ price: '1.0832', change: '-0.5%', direction: 'down' })
    expect(
      assetShareMarket({ ...market, changePct: 0, currency: 'USD' }, format)?.direction,
    ).toBeNull()
    expect(assetShareMarket({ ...market, changePct: null, currency: 'USD' }, format)).toEqual({
      price: '$97,430.12',
      change: null,
      direction: null,
    })
    expect(assetShareMarket(null, format)).toBeNull()
  })

  it('writes a group’s or an asset’s text: description, price and members', () => {
    const members = membersStat({ memberCount: 9640 }, format, m)
    expect(members).toEqual({ value: '9,640', label: 'members' })
    expect(communityShareDescription('Rates and liquidity', members, null)).toBe(
      'Rates and liquidity · 9,640 members',
    )
    expect(
      communityShareDescription('Bitcoin', null, {
        price: '$97,430.12',
        change: '+2.14%',
        direction: 'up',
      }),
    ).toBe('Bitcoin · $97,430.12 +2.14%')
    expect(communityShareDescription(null, null, null)).toBeNull()
  })
})
