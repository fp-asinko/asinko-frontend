'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef } from 'react'
import { cn } from '@/lib/utils'

/**
 * The hint after the questions (specs/onboarding OB3-07, R3-Q2): a sepia portrait with "?", never
 * a name, a face or a percent, and "soon you'll find out who". Its title takes the focus, so the
 * screen reader hears that the answers were saved and what came of them.
 */
export function HintCard({
  headingLevel = 3,
  panel = false,
}: {
  /** Under the step's title: an h2 in the modal (its title), an h1 on the page. */
  headingLevel?: 2 | 3
  /** The modal's dark panel shows the portrait from lg (R3-12): here, only below. */
  panel?: boolean
}) {
  const t = useTranslations('onboarding.questions')
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const titleId = useId()
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const focus = () => title.current?.focus({ preventScroll: true })
    focus()
    // In the modal, "See my hint" just left the DOM: Base UI gives the focus to the dialog after
    // this effect, so the title takes it again on the next frame.
    const frame = requestAnimationFrame(focus)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <span
        aria-hidden
        className={cn(
          'flex size-16 shrink-0 items-center justify-center rounded-full border border-hint-dark bg-radial-[at_35%_30%] from-hint-light via-hint-mid via-60% to-hint-dark font-serif text-2xl font-bold text-hint-ink italic',
          panel && 'lg:hidden',
        )}
      >
        ?
      </span>
      <div className="flex flex-col gap-1.5">
        <p className="type-meta font-semibold tracking-[0.06em] text-muted-foreground uppercase">
          {t('hint.label')}
        </p>
        {/* Focused only by code (tabIndex -1): no ring. */}
        <Heading
          id={titleId}
          ref={title}
          tabIndex={-1}
          className="text-[1.875rem] leading-[1.15] font-bold tracking-[-0.02em] outline-none"
        >
          {t('hint.title')}
        </Heading>
        <p className="mt-1 type-ui">{t('hint.soon')}</p>
      </div>
      <p className="type-meta text-muted-foreground">{t('game')}</p>
    </section>
  )
}
