import { RadioIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { CORNER, PromoCard } from '@/components/organisms/promo-card'

/** A blue circle with a signal's waves, cut by the card's corner (specs/promo-carousel PC-01). */
function Signal() {
  return (
    <svg aria-hidden viewBox="0 0 120 120" className={CORNER}>
      <circle cx="60" cy="60" r="60" className="fill-brand-dot" />
      <g className="fill-none stroke-brand-dot-foreground/30" strokeWidth="3" strokeLinecap="round">
        <circle cx="60" cy="60" r="8" />
        <path d="M38 38 A31 31 0 0 0 38 82 M82 38 A31 31 0 0 1 82 82" />
        <path d="M26 26 A48 48 0 0 0 26 94 M94 26 A48 48 0 0 1 94 94" />
      </g>
    </svg>
  )
}

/** Live streams, coming soon (specs/promo-carousel PC-01, PC-02): an announcement, no link. */
export function LiveBanner() {
  const t = useTranslations('promos')
  const badge = useTranslations('seasonTokens')('badge')
  return (
    <PromoCard
      label={t('live.label')}
      icon={RadioIcon}
      badge={badge}
      title={t('live.title')}
      illustration={<Signal />}
    />
  )
}
