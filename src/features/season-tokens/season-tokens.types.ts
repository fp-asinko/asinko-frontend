/**
 * Where the viewer stands with the Season Tokens waitlist (specs/season-tokens-banner § 4):
 * without a session, off it, or on it. A failed read counts as off it (ST-12).
 */
export type WaitlistStatus = 'guest' | 'open' | 'joined'
