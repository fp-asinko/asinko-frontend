'use client'

import type { ComponentProps } from 'react'
import { Collapsible } from '@/components/ui/collapsible'
import { toggleClosed } from '@/lib/sidebar-closed'

/** A cookie's current value, as the browser has it. */
function current(cookie: string) {
  return document.cookie
    .split('; ')
    .find((pair) => pair.startsWith(`${cookie}=`))
    ?.slice(cookie.length + 1)
}

/**
 * shadcn's Collapsible that remembers, on this device, whether it was folded
 * (specs/sidebar-sections SS-08): its key goes in `cookie`, the server reads it and passes
 * `defaultOpen`, so the page arrives as it was left.
 */
export function RememberedCollapsible({
  cookie,
  name,
  onOpenChange,
  ...props
}: ComponentProps<typeof Collapsible> & {
  /** The cookie that keeps the folded ones of its group (e.g. the left column's). */
  cookie: string
  /** Its key in the cookie. */
  name: string
}) {
  return (
    <Collapsible
      {...props}
      onOpenChange={(open, details) => {
        // Nothing private in it (which sections are folded): no `secure`, and Lax is the browsers'
        // default (bytes count on every route, SS-13).
        document.cookie = `${cookie}=${toggleClosed(current(cookie), name, open)}; path=/; max-age=31536000`
        onOpenChange?.(open, details)
      }}
    />
  )
}
