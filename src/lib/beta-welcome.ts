/** The beta's welcome, already seen in this browser (specs/beta BT-08). */
export const BETA_WELCOME_COOKIE = 'asinko-beta-welcome'

const YEAR = 60 * 60 * 24 * 365

/**
 * Written by the browser when the welcome closes, however it closes (BT-08): a preference of the
 * interface, nothing personal. The layout reads it with cookies() and, with it, draws nothing.
 */
export function writeBetaWelcomeSeen(): void {
  const secure = window.location.protocol === 'https:' ? '; secure' : ''
  document.cookie = `${BETA_WELCOME_COOKIE}=1; max-age=${YEAR}; path=/; samesite=lax${secure}`
}
