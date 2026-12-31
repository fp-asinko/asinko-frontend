/**
 * The beta's welcome, already closed (specs/beta BT-08): every context starts with it, or the
 * window would cover the page in every test. e2e/beta.spec.ts starts without it.
 */
export const WELCOME_SEEN = {
  name: 'asinko-beta-welcome',
  value: '1',
  domain: 'localhost',
  path: '/',
  expires: -1,
  httpOnly: false,
  secure: false,
  sameSite: 'Lax' as const,
}
