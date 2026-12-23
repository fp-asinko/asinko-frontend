import { Suspense } from 'react'
import { RecentlyViewedSlot, RightColumn } from '@/components/organisms/right-column'
import { SeasonTokensBanner } from '@/features/season-tokens/components/season-tokens-banner'
import {
  NotifyLaunchSkeleton,
  WaitlistNotify,
} from '@/features/season-tokens/components/waitlist-notify'
import { GUEST_OWNER } from '@/lib/recently-viewed'
import { getViewer } from '@/lib/session'

// The Home's right column: the Season Tokens banner (specs/season-tokens-banner), then "Recently
// viewed" (specs/recently-viewed), which arrives after the page loads and so goes below. Only here
// (specs/community-widgets CW-02). Imported by path, not by the features' index (seo.md). The
// banner's button waits for the waitlist on its own (Suspense): the column does not.
export default async function HomeRight() {
  const viewer = await getViewer()
  return (
    <RightColumn>
      <SeasonTokensBanner
        notify={
          <Suspense fallback={<NotifyLaunchSkeleton />}>
            <WaitlistNotify />
          </Suspense>
        }
      />
      {/* Each account its own list, and the guest too (specs/recently-viewed RV-10). */}
      <RecentlyViewedSlot owner={viewer?.id ?? GUEST_OWNER} />
    </RightColumn>
  )
}
