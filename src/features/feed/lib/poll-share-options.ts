import type { PollOption } from '../feed.types'

/** How many options a poll's share card has room for (specs/share-cards SC-10). */
export const POLL_SHARE_OPTIONS = 3

export type PollShareChoice = { label: string; share: number | null; leading: boolean }

/**
 * The options a poll's card shows (SC-10): with results, the three with most votes, the leading
 * one marked (none on a tie at the top); without results or votes, the first three, with no share.
 * `hidden` is how many are left out.
 */
export function pollShareOptions(options: readonly PollOption[]): {
  shown: PollShareChoice[]
  hidden: number
} {
  const voted = options.some((option) => (option.votes ?? 0) > 0 && option.share !== null)
  const ordered = voted
    ? [...options].sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0))
    : [...options]
  const top = ordered[0]?.votes ?? 0
  const tied = ordered.filter((option) => (option.votes ?? 0) === top).length > 1
  const shown = ordered.slice(0, POLL_SHARE_OPTIONS).map((option, i) => ({
    label: option.label.trim(),
    share: voted ? (option.share ?? 0) : null,
    leading: voted && i === 0 && !tied,
  }))
  return { shown, hidden: Math.max(0, options.length - POLL_SHARE_OPTIONS) }
}
