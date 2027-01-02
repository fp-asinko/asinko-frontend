import { RecentlyViewedSlot, RightColumn } from '@/components/organisms/right-column'
import { PromoCarousel } from '@/features/promos/components/promo-carousel'
import { SeasonTokensBanner } from '@/features/season-tokens/components/season-tokens-banner'
import { GUEST_OWNER } from '@/lib/recently-viewed'
import { getViewer } from '@/lib/session'

// The Home's right column: the banners, Season Tokens first (specs/season-tokens-banner,
// specs/promo-carousel PC-11), then "Recently
// viewed" (specs/recently-viewed), which arrives after the page loads and so goes below. Only here
// and on the legal pages, which reexport it (specs/community-widgets CW-02, specs/legal-pages-polish). Imported by path, not by the features' index (seo.md). For now
// the banner goes without its text and its button (ST-17): to bring them back, pass it
// notify={<Suspense fallback={<NotifyLaunchSkeleton />}><WaitlistNotify /></Suspense>}.
export default async function HomeRight() {
  const viewer = await getViewer()
  return (
    <RightColumn>
      <PromoCarousel tokens={<SeasonTokensBanner />} />
      {/* Each account its own list, and the guest too (specs/recently-viewed RV-10). */}
      <RecentlyViewedSlot owner={viewer?.id ?? GUEST_OWNER} />
    </RightColumn>
  )
}
