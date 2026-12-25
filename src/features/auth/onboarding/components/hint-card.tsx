'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef } from 'react'

/**
 * The hint after the questions (specs/onboarding OB3-07, R3-Q2): a sepia portrait with "?", never
 * a name, a face or a percent, and "soon you'll find out who". Its title takes the focus, so the
 * screen reader hears that the answers were saved and what came of them.
 */
export function HintCard() {
  const t = useTranslations('onboarding.questions')
  const titleId = useId()
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex items-center gap-4 rounded-2xl bg-surface p-4">
        <span
          aria-hidden
          className="flex size-14 shrink-0 items-center justify-center rounded-full border border-hint-dark bg-radial-[at_35%_30%] from-hint-light via-hint-mid via-60% to-hint-dark font-serif text-xl font-bold text-hint-ink italic"
        >
          ?
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="type-section text-muted-foreground">{t('hint.label')}</p>
          {/* Focused only by code (tabIndex -1): no ring. */}
          <h3 id={titleId} ref={title} tabIndex={-1} className="type-post-title outline-none">
            {t('hint.title')}
          </h3>
          <p className="type-ui text-muted-foreground">{t('hint.soon')}</p>
        </div>
      </div>
      <p className="type-meta text-muted-foreground">{t('game')}</p>
    </section>
  )
}
