import type { ErrorEvent } from '@sentry/nextjs'

// Error reporting only (F-35): no tracing, no session replay (privacy and the 150 KB JS budget).
// Never send personal data or secrets (engineering-principles.md § Observabilidad).

/** An address without its query or hash: a search's `?q=` can say something personal. */
const withoutQuery = (url: string) => url.split(/[?#]/)[0] ?? ''

/** Where breadcrumbs carry an address: navigations (`from`, `to`) and requests (`url`). */
const URL_FIELDS = ['url', 'from', 'to'] as const

/**
 * Removes cookies, headers, query strings, request bodies and user data from an event, and the
 * query of each address in its breadcrumbs: the pages visited before the error (2026-12-09).
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    delete event.request.cookies
    delete event.request.headers
    delete event.request.query_string
    delete event.request.data
    if (event.request.url) event.request.url = withoutQuery(event.request.url)
  }
  for (const crumb of event.breadcrumbs ?? []) {
    if (!crumb.data) continue
    for (const field of URL_FIELDS) {
      const value: unknown = crumb.data[field]
      if (typeof value === 'string') crumb.data[field] = withoutQuery(value)
    }
  }
  delete event.user
  return event
}

export function buildSentryOptions(dsn: string, environment: string) {
  return {
    dsn,
    environment,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    beforeSend: scrubEvent,
  }
}
