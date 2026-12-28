/**
 * The left column's sections left unlike they start, remembered per device (specs/sidebar-sections
 * SS-08): folded for those that start open, open for "Resources", which starts folded
 * (specs/sidebar-resources RS-03). A cookie the browser writes (`RememberedCollapsible`) and the
 * server reads, so the page arrives as it was left. Keys joined by dots, which a cookie takes as they are: nothing to encode, and
 * less code on every route (SS-13). Input from the person: only known-looking keys survive.
 */
export const SIDEBAR_CLOSED_COOKIE = 'asinko-sidebar-closed'

const KEY = /^[a-z-]{1,24}$/

/** The keys in the cookie's value; anything else is dropped. */
export function parseRemembered(raw = ''): string[] {
  return [...new Set(raw.split('.').filter((key) => KEY.test(key)))].slice(0, 12)
}

/** The cookie's value once a section is left unlike it starts (`differs`), or back as it starts. */
export function toggleRemembered(raw: string | undefined, key: string, differs: boolean): string {
  const keys = new Set(parseRemembered(raw))
  if (differs) keys.add(key)
  else keys.delete(key)
  return [...keys].join('.')
}
