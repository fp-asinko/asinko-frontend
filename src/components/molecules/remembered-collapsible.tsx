'use client'

import type { ComponentProps } from 'react'
import { Collapsible } from '@/components/ui/collapsible'
import { toggleRemembered } from '@/lib/sidebar-closed'

/** A cookie's current value, as the browser has it. */
function current(cookie: string) {
  return document.cookie
    .split('; ')
    .find((pair) => pair.startsWith(`${cookie}=`))
    ?.slice(cookie.length + 1)
}

/**
 * shadcn's Collapsible that remembers, on this device, whether it was left unlike it starts
 * (specs/sidebar-sections SS-08, specs/sidebar-resources RS-03): its key goes in `cookie` while
 * it differs from `initialOpen`; the server reads it and passes `defaultOpen`, so the page arrives
 * as it was left.
 */
export function RememberedCollapsible({
  cookie,
  name,
  initialOpen = true,
  onOpenChange,
  ...props
}: ComponentProps<typeof Collapsible> & {
  /** The cookie that keeps the folded ones of its group (e.g. the left column's). */
  cookie: string
  /** Its key in the cookie. */
  name: string
  /** How it starts on a device that remembers nothing: open, unless said. */
  initialOpen?: boolean
}) {
  return (
    <Collapsible
      {...props}
      onOpenChange={(open, details) => {
        // Nothing private in it (which sections are folded): no `secure`, and Lax is the browsers'
        // default (bytes count on every route, SS-13).
        document.cookie = `${cookie}=${toggleRemembered(current(cookie), name, open !== initialOpen)}; path=/; max-age=31536000`
        onOpenChange?.(open, details)
      }}
    />
  )
}
