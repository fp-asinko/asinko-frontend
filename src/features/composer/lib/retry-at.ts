/**
 * When the daily cap frees a place again (P-042: 10 theses in 24 hours, `429 RATE_LIMITED` with
 * `retryAfter`), as an instant. It may come as a date or as seconds; anything else, none.
 */
export function retryAtOf(retryAfter: string | undefined, now = Date.now()): string | undefined {
  if (!retryAfter) return undefined
  const seconds = /^\d+$/.test(retryAfter) ? Number(retryAfter) : NaN
  const at = Number.isFinite(seconds) ? now + seconds * 1000 : Date.parse(retryAfter)
  return Number.isNaN(at) ? undefined : new Date(at).toISOString()
}
