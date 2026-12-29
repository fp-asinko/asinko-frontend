const OWN = new Set([
  'REQUEST_PENDING',
  'BLOCKED',
  'RECIPIENT_UNAVAILABLE',
  'NOT_FOLLOWING',
  'RATE_LIMITED',
])

export type MessagesErrorKey =
  | 'errors.REQUEST_PENDING'
  | 'errors.BLOCKED'
  | 'errors.RECIPIENT_UNAVAILABLE'
  | 'errors.NOT_FOLLOWING'
  | 'errors.RATE_LIMITED'
  | 'errors.generic'

/**
 * The window's text for an action's `errorKey` (`api.errors.<CODE>`): the `api` namespace does not
 * reach the browser, so the window carries its own texts for the codes it explains and a generic
 * one for the rest.
 */
export function messagesErrorKey(errorKey: string): MessagesErrorKey {
  const code = errorKey.replace(/^api\.errors\./, '')
  return OWN.has(code) ? (`errors.${code}` as MessagesErrorKey) : 'errors.generic'
}
