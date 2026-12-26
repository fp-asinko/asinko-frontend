'use client'

import { useTranslations } from 'next-intl'
import { useJoined } from '@/components/organisms/join'
import { cn } from '@/lib/utils'
import { interestsOf } from '../lib/suggestions'
import type { Topic } from '../onboarding.types'

const TONE = {
  // On the dark panel (R3-6), with its dark tokens: light pills, as the simulation.
  dark: 'bg-foreground text-background',
  // On the step, in a phone (R3-Q7).
  light: 'bg-muted text-foreground',
} as const

/** Your interests as pills (specs/onboarding OB3-12): the backend's names, in the page's language. */
export function InterestPills({
  topics,
  tone,
  className,
}: {
  topics: readonly Topic[]
  tone: keyof typeof TONE
  className?: string
}) {
  return (
    <ul className={cn('flex gap-1.5', className)}>
      {topics.map((topic) => (
        <li
          key={topic.slug}
          className={cn(
            'inline-flex h-7 shrink-0 items-center rounded-full px-3 type-meta font-semibold motion-safe:animate-pop-in',
            TONE[tone],
          )}
        >
          {topic.name}
        </li>
      ))}
    </ul>
  )
}

/**
 * Your interests on a phone (specs/onboarding R3-Q7): without the panel, one line over the groups,
 * scrolling sideways when it does not fit. Only once there is one.
 */
export function InterestsLine({
  groups,
}: {
  groups: readonly { slug: string; topics: readonly Topic[] }[]
}) {
  const t = useTranslations('onboarding.aside')
  const topics = interestsOf(useJoined().joinedSlugs, groups)
  if (topics.length === 0) return null
  return (
    <div className="flex min-w-0 items-center gap-2 lg:hidden">
      <p className="shrink-0 type-meta text-muted-foreground">{t('interests')}</p>
      {/* Focusable, so the keyboard can scroll what does not fit (axe scrollable-region-focusable). */}
      <div
        role="region"
        aria-label={t('interests')}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling region has to take the focus for the keyboard to scroll it
        tabIndex={0}
        className="min-w-0 overflow-x-auto rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <InterestPills topics={topics} tone="light" />
      </div>
    </div>
  )
}
