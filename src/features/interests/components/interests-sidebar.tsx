import { cookies } from 'next/headers'
import { env } from '@/env'
import { readRecent, RECENT_COOKIE } from '@/lib/recent-places'
import { parseRemembered, SIDEBAR_CLOSED_COOKIE } from '@/lib/sidebar-closed'
import { mockDelay } from '@/lib/api'
import { getViewer } from '@/lib/session'
import { getInterests } from '../lib/interests-api'
import { DEV_SAMPLE_ASSETS } from '../interests.constants'
import { InterestsSections } from './interests-sections'

/** Loads the column's data on the server (from the API: mocks today, the backend tomorrow). */
export async function InterestsSidebar({
  legalPublished = false,
}: {
  /** The legal pages are published (specs/launch-0104 LA-12): the layout knows. */
  legalPublished?: boolean
}) {
  // A slow backend on demand, for the e2e of the streaming (mocks only, never production).
  await mockDelay()
  const viewer = await getViewer()
  const interests = await getInterests(viewer, {
    // With the real backend and mocked assets (development only), a test account that follows no
    // asset still shows some tiles. src/env.ts refuses API_MOCKS=missing in production.
    sampleAssets: env.API_MOCKS === 'missing' ? DEV_SAMPLE_ASSETS : [],
  })
  // The sections this device left unlike they start: the page arrives that way (specs/sidebar-sections
  // SS-08, specs/sidebar-resources RS-03).
  const jar = await cookies()
  const closed = parseRemembered(jar.get(SIDEBAR_CLOSED_COOKIE)?.value)
  // What this account visited last, on this device (specs/sidebar-sections SS-01, SS-04).
  const owner = interests.signedIn && viewer ? viewer.id : null
  const recent = owner ? readRecent(jar.get(RECENT_COOKIE)?.value, owner) : []
  return (
    <InterestsSections
      interests={interests}
      remembered={closed}
      recent={recent}
      owner={owner}
      legalPublished={legalPublished}
    />
  )
}
