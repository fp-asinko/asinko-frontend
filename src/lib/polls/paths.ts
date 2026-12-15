/**
 * The page of a poll, the same in every locale, as a thesis's: /poll/{id} (specs/poll-create
 * PL-17). Encoded: an id never changes the route. Without the locale: the localized Link adds it.
 */
export function pollPath(id: string): string {
  return `/poll/${encodeURIComponent(id)}`
}
