/**
 * The left column's folded sections, remembered per device (specs/sidebar-sections SS-08): a
 * cookie the browser writes (`RememberedCollapsible`) and the server reads, so the page arrives
 * already folded. Keys joined by dots, which a cookie takes as they are: nothing to encode, and
 * less code on every route (SS-13). Input from the person: only known-looking keys survive.
 */
export const SIDEBAR_CLOSED_COOKIE = 'asinko-sidebar-closed'

const KEY = /^[a-z-]{1,24}$/

/** The keys in the cookie's value; anything else is dropped. */
export function parseClosed(raw = ''): string[] {
  return [...new Set(raw.split('.').filter((key) => KEY.test(key)))].slice(0, 12)
}

/** The cookie's value after folding (`open: false`) or unfolding a section. */
export function toggleClosed(raw: string | undefined, key: string, open: boolean): string {
  const closed = new Set(parseClosed(raw))
  if (open) closed.delete(key)
  else closed.add(key)
  return [...closed].join('.')
}
