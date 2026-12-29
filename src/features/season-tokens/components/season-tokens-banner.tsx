import { HexagonIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type ReactNode } from 'react'

/** The design's blue hexagon, cut by the card's corner: illustration, not an icon (ST-05). */
function Hexagon() {
  const points = (r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const angle = (Math.PI / 3) * i - Math.PI / 2
      return `${60 + r * Math.cos(angle)},${60 + r * Math.sin(angle)}`
    }).join(' ')
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 120"
      className="pointer-events-none absolute -top-9 -right-9 size-28"
    >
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
 * The Season Tokens banner of the Home's right column (specs/season-tokens-banner, variant C · Creators):
 * a dark card that announces the tokens, "Coming soon", and "Notify me at launch". Never a balance
 * (specs/right-column RC-02 Q1). Blue only here (design-system.md). `notify` is the button: the page
 * draws it in a Suspense, so the text does not wait for the list (`WaitlistNotify`). Without it, the
 * title alone: what explains the tokens goes with its button, and both are out for now (ST-17).
 */
export function SeasonTokensBanner({ notify }: { notify?: ReactNode }) {
  const t = useTranslations('seasonTokens')
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className="relative m-3.5 overflow-hidden rounded-xl bg-primary px-4 pt-4 pb-4.5 text-primary-foreground dark:border dark:bg-surface dark:text-foreground"
    >
      <Hexagon />
      <div className="relative flex items-center gap-2">
        <span className="flex items-center gap-1.5 type-section">
          <HexagonIcon aria-hidden className="size-4" />
          {t('label')}
        </span>
        <span className="rounded-full bg-primary-foreground/10 px-2 type-meta font-semibold dark:bg-muted dark:text-muted-foreground">
          {t('badge')}
        </span>
      </div>
      <h2 id={titleId} className="relative mt-3 pr-14 text-xl leading-tight font-bold text-balance">
        {t('title')}
      </h2>
      {notify && (
        <>
          <p className="relative mt-2 mb-4 type-small text-primary-foreground/75 dark:text-muted-foreground">
            {t('body')}
          </p>
          {notify}
        </>
      )}
    </section>
  )
}
