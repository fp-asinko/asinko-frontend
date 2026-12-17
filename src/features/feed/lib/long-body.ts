/** Bodies longer than this get "See more" (6 lines at 15px in the 748px column, roughly). */
const LONG_BODY = 420

/**
 * Whether a card clamps a Markdown text to 6 lines with "See more": a post's body, a poll's
 * description (specs/poll-create Q9).
 */
export function isLongBody(body: string) {
  return body.length > LONG_BODY || body.split('\n').length > 6
}
