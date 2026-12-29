import type { createFormatter } from 'next-intl'
import type { AssetSummary, CommunityPage, ProfileDetails } from '../communities.types'

/** What formats numbers: getFormatter() of the link's language. */
type Formatter = Pick<ReturnType<typeof createFormatter>, 'number'>

/** The `shareImage` messages these cards use, already bound to the link's language. */
type Messages = {
  stat: (key: 'accuracy' | 'resolved' | 'followers' | 'members', count: number) => string
  noResolved: string
  accuracy: (rate: string) => string
}

type Stat = { value: string; label: string }

/** A count as the cards say it: compact from 10,000 (12.4K), as the feed (home/design.md § 8). */
export function shareCount(format: Formatter, value: number): string {
  return format.number(
    value,
    Math.abs(value) >= 10_000 ? { notation: 'compact', maximumFractionDigits: 1 } : {},
  )
}

/** Cut at a word with "…", for a box the card cannot measure. */
export function cutText(text: string | null, max: number): string | null {
  const tidy = text?.trim().replace(/\s+/g, ' ')
  if (!tidy) return null
  if (tidy.length <= max) return tidy
  const cut = tidy.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s.,;:!?-]+$/, '')}…`
}

/**
 * A profile's numbers (specs/share-cards SC-15): accuracy, theses resolved and followers. Without
 * resolved theses, "No resolved theses yet" in the accuracy's place, and the followers.
 */
export function profileShareStats(
  profile: Pick<
    ProfileDetails,
    'accuracyRate' | 'correctCount' | 'incorrectCount' | 'followerCount'
  >,
  format: Formatter,
  m: Messages,
): { stats: Stat[]; note: string | null } {
  const resolved = profile.correctCount + profile.incorrectCount
  const followers = {
    value: shareCount(format, profile.followerCount),
    label: m.stat('followers', profile.followerCount),
  }
  if (resolved === 0 || profile.accuracyRate === null) {
    return { stats: [followers], note: m.noResolved }
  }
  return {
    stats: [
      {
        value: format.number(profile.accuracyRate, { style: 'percent' }),
        label: m.stat('accuracy', resolved),
      },
      { value: shareCount(format, resolved), label: m.stat('resolved', resolved) },
      followers,
    ],
    note: null,
  }
}

/**
 * A profile's text for other apps (SC-02): what its card says, "72% accuracy · 18 theses resolved ·
 * 1,204 followers", then its headline or its bio.
 */
export function profileShareDescription(
  profile: Pick<
    ProfileDetails,
    'accuracyRate' | 'correctCount' | 'incorrectCount' | 'followerCount' | 'headline' | 'bio'
  >,
  format: Formatter,
  m: Messages,
): string {
  const { stats, note } = profileShareStats(profile, format, m)
  const numbers = [
    ...(note ? [note] : []),
    ...stats.map((stat, i) =>
      !note && i === 0 ? m.accuracy(stat.value) : `${stat.value} ${stat.label}`,
    ),
  ].join(' · ')
  const about = cutText(profile.headline || profile.bio, 120)
  return about ? `${numbers}. ${about}` : numbers
}

/** An asset's price and the day's change as its page shows them (SC-18); null without a price. */
export function assetShareMarket(
  market: AssetSummary['market'],
  format: Formatter,
): { price: string; change: string | null; direction: 'up' | 'down' | null } | null {
  if (!market) return null
  const price = format.number(market.price, {
    ...(market.currency ? { style: 'currency' as const, currency: market.currency } : {}),
    // A currency pair, as anything under one, with four decimals (1.0832), as asset-market.tsx.
    maximumFractionDigits: market.price < 1 || !market.currency ? 4 : 2,
  })
  const change = market.changePct
  if (change === null) return { price, change: null, direction: null }
  return {
    price,
    // The sign says it too: the color is never the only sign.
    change: format.number(change / 100, {
      style: 'percent',
      signDisplay: 'exceptZero',
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    }),
    direction: change > 0 ? 'up' : change < 0 ? 'down' : null,
  }
}

/** A group's or an asset's members, as its card counts them (SC-17). */
export function membersStat(
  page: Pick<CommunityPage, 'memberCount'>,
  format: Formatter,
  m: Pick<Messages, 'stat'>,
): Stat {
  return { value: shareCount(format, page.memberCount), label: m.stat('members', page.memberCount) }
}

/** A group's or an asset's text for other apps (SC-02): its description, then its members. */
export function communityShareDescription(
  about: string | null,
  members: Stat | null,
  market: ReturnType<typeof assetShareMarket>,
): string | null {
  const parts = [
    cutText(about, 140),
    market ? [market.price, market.change].filter(Boolean).join(' ') : null,
    members ? `${members.value} ${members.label}` : null,
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : null
}
