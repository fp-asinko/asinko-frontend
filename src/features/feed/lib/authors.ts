import type { Author, DeletedAuthor, LiveAuthor } from '../feed.types'

/** A deleted account's author (P-076, specs/backend-answer-1230 BR-02). */
export const DELETED_AUTHOR: DeletedAuthor = { deleted: true }

/** The author, when their account still exists; null for none and for a deleted account. */
export function liveAuthor(author: Author | null | undefined): LiveAuthor | null {
  return author && !author.deleted ? author : null
}
