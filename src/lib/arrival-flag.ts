/**
 * Reads a one-time `?name=1` a link left on arrival, and takes it out of the URL (specs/profile-menu
 * § 4): the menu's "Edit profile" and "Drafts" open their window when the page arrives, and a
 * reload does not open it again. `replaceState(null, …)`, as Next's guide: its router follows it.
 */
export function takeArrivalFlag(name: string): boolean {
  const url = new URL(window.location.href)
  if (url.searchParams.get(name) !== '1') return false
  url.searchParams.delete(name)
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  return true
}
