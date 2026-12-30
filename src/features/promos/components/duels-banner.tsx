import { SwordsIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { CORNER, PromoCard } from '@/components/organisms/promo-card'

/** Two crossed swords on a blue diamond, cut by the card's corner (specs/promo-carousel PC-01). */
function Swords() {
  return (
    <svg aria-hidden viewBox="0 0 120 120" className={CORNER}>
      <rect
        x="18"
        y="18"
        width="84"
        height="84"
        rx="6"
        transform="rotate(45 60 60)"
        className="fill-brand-dot"
      />
      <g className="fill-none stroke-brand-dot-foreground/30" strokeWidth="3" strokeLinecap="round">
        <path d="M40 40 L80 80 M80 40 L40 80" />
        <path d="M70 78 L78 70 M42 70 L50 78" />
      </g>
    </svg>
  )
}

/**
 * Duels, coming soon (specs/promo-carousel PC-01, PC-02): an announcement, no link, never a stake
 * (phase 4 needs legal validation first, docs/product/overview.md).
 */
export function DuelsBanner() {
  const t = useTranslations('promos')
  const badge = useTranslations('seasonTokens')('badge')
  return (
    <PromoCard
      label={t('duels.label')}
      icon={SwordsIcon}
      badge={badge}
      title={t('duels.title')}
      illustration={<Swords />}
    />
  )
}
