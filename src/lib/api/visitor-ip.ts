import 'server-only'
import { headers } from 'next/headers'
import { z } from 'zod'

// The visitor's IP, for the backend's rate limit (specs/rate-limit-ip, P-063). Only from
// x-forwarded-for, which Vercel rewrites with the address that connected (Q2): one header,
// documented, so nobody chooses which one we read.

const ipSchema = z.union([z.ipv4(), z.ipv6()])

/** The first address of x-forwarded-for, if it is an IP (RL-03). Pure: tested without Next. */
export function parseForwardedFor(value: string | null | undefined): string | undefined {
  const first = value?.split(',')[0]?.trim()
  const parsed = ipSchema.safeParse(first)
  return parsed.success ? parsed.data : undefined
}

/**
 * The visitor's IP in the current request, or undefined: no header, outside a request (headers()
 * throws there) or not an IP. Never throws: a request goes on without the header (RL-07).
 */
export async function visitorIp(): Promise<string | undefined> {
  try {
    return parseForwardedFor((await headers()).get('x-forwarded-for'))
  } catch {
    return undefined
  }
}
