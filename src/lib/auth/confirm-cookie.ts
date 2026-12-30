import 'server-only'
import { cookies } from 'next/headers'
import { CONFIRM_COOKIE, keptConfirm } from './confirm'

// The confirmation link's cookie from the server (specs/launch-0104 design.md § 3.3). Deleting only
// from a Server Action or a Route Handler.

/** The token the email's link left, with where the welcome step ends. */
export async function readConfirm() {
  return keptConfirm((await cookies()).get(CONFIRM_COOKIE)?.value)
}

export async function clearConfirm(): Promise<void> {
  ;(await cookies()).delete({ name: CONFIRM_COOKIE, path: '/' })
}
