import type { Author, DeletedAuthor, LiveAuthor } from '../feed.types'

/** A deleted account's author (P-076, specs/backend-answer-1230 BR-02). */
export const DELETED_AUTHOR: DeletedAuthor = { deleted: true }

/** The author, when their account still exists; null for none and for a deleted account. */
export function liveAuthor(author: Author | null | undefined): LiveAuthor | null {
  return author && !author.deleted ? author : null
}

/**
 * The name of a personal channel: its author's handle. A deleted account's channel is `#del_…`, so
 * it says `deletedLabel` instead (specs/backend-answer-1230 BR-02); without an author, `fallback`.
 */
export function channelName(
  author: Author | null | undefined,
  fallback: string,
  deletedLabel: string,
): string {
  if (author?.deleted) return deletedLabel
  return liveAuthor(author)?.handle ?? fallback
}

/**
 * Whether a share image names where it was published: not for a deleted account's personal
 * channel, whose handle is `#del_…` (specs/backend-answer-1230 BR-02).
 */
export function showsChannel(
  community: { personal: boolean } | null | undefined,
  author: Author | null | undefined,
): boolean {
  return Boolean(community) && !(community?.personal && author?.deleted)
}
