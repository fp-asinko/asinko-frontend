import { fold } from '@/lib/text/fold'

/** With a query, how many pages are read at most: 200 people (specs/message-compose NM-08). */
export const FOLLOWING_PAGES_MAX = 10

/** As P-081 cuts it: longer queries are cut, without an error. */
const QUERY_MAX = 100

/**
 * What is searched among the people you follow (specs/message-compose DNM-3): without the spaces at
 * the edges nor an `@` in front, up to 100 characters.
 */
export function cleanQuery(q: string): string {
  return q.trim().replace(/^@+/, '').trim().slice(0, QUERY_MAX)
}

/**
 * Whether a person's username or name contains the query, without accents nor case (NM-07). An
 * empty query matches everyone.
 */
export function matchesPerson(
  person: { username: string; displayName: string | null },
  q: string,
): boolean {
  const term = fold(cleanQuery(q))
  if (!term) return true
  return fold(person.username).includes(term) || fold(person.displayName ?? '').includes(term)
}
