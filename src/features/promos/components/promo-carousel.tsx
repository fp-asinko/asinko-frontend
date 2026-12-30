import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { BannerCarousel } from '@/components/organisms/banner-carousel'
import { DuelsBanner } from './duels-banner'
import { LiveBanner } from './live-banner'

/**
 * The right column's banners (specs/promo-carousel): Tokens, Duels and Live, taking turns
 * (PC-04). Tokens comes from the route (a feature does not import another). The banners are drawn
 * here, on the server; the carousel gets them ready (PC-12).
 */
export function PromoCarousel({ tokens }: { tokens: ReactNode }) {
  const t = useTranslations('promos')
  return (
    <BannerCarousel
      label={t('label')}
      slides={[tokens, <DuelsBanner key="duels" />, <LiveBanner key="live" />]}
    />
  )
}
