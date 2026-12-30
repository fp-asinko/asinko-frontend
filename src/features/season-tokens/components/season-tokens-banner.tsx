import { HexagonIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { CORNER, PromoCard } from '@/components/organisms/promo-card'
import { cn } from '@/lib/utils'

/** The design's blue hexagon, cut by the card's corner: illustration, not an icon (ST-05). */
function Hexagon() {
  const points = (r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const angle = (Math.PI / 3) * i - Math.PI / 2
      return `${60 + r * Math.cos(angle)},${60 + r * Math.sin(angle)}`
    }).join(' ')
  return (
    <svg aria-hidden viewBox="0 0 120 120" className={CORNER}>
      <polygon points={points(60)} className="fill-brand-dot" />
      <polygon
        points={points(38)}
        className="fill-none stroke-brand-dot-foreground/30"
        strokeWidth="2"
      />
    </svg>
  )
}

/**
 * The Season Tokens banner of the right column (specs/season-tokens-banner, variant C · Creators):
 * a light card in both themes (specs/launch-0104 LA-60) that announces the tokens, "Coming soon",
 * and "Notify me at launch". Never a balance (specs/right-column RC-02 Q1). The first of the
 * column's banners (specs/promo-carousel PC-01), which place it. `notify` is the button: the page
 * draws it in a Suspense, so the text does not wait for the list (`WaitlistNotify`). Without it,
 * the title alone: what explains the tokens goes with its button, and both are out for now (ST-17).
 */
export function SeasonTokensBanner({
  notify,
  className,
}: {
  notify?: ReactNode
  className?: string
}) {
  const t = useTranslations('seasonTokens')

  return (
    <PromoCard
      label={t('label')}
      icon={HexagonIcon}
      badge={t('badge')}
      title={t('title')}
      illustration={<Hexagon />}
      className={cn(className)}
    >
      {notify && (
        <>
          <p className="relative mt-2 mb-3 type-small text-muted-foreground">{t('body')}</p>
          {notify}
        </>
      )}
    </PromoCard>
  )
}
