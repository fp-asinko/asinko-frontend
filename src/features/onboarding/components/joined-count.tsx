'use client'

import { useTranslations } from 'next-intl'
import { useJoined } from '@/components/organisms/join'

/**
 * "You joined N groups" (specs/onboarding OB-07): counts the suggested groups joined during this
 * visit, from the shared membership state, and the screen reader hears each change.
 */
export function JoinedCount({ slugs }: { slugs: readonly string[] }) {
  const t = useTranslations('onboarding.groups')
  const joined = useJoined()
  const count = slugs.filter((slug) => joined.has(slug)).length
  return (
    <p aria-live="polite" className="type-small text-muted-foreground">
      {t('joined', { count })}
    </p>
  )
}
