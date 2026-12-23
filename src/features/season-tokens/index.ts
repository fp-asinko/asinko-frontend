// The Season Tokens banner (specs/season-tokens-banner). Pages import the banner by its path
// (seo.md); this barrel is for types and the server's status.
export { getWaitlistStatus } from './lib/waitlist-api'
export type { WaitlistStatus } from './season-tokens.types'
