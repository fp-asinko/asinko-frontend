'use client'

import { useTranslations } from 'next-intl'
import { useJoined } from '@/components/organisms/join'
import { PRIMARY_PILL, QUIET_PILL } from './pills'

/**
 * A step's way on (specs/onboarding OB3-13, OB3-16): "Skip for now" while none of its suggestions
 * was joined or followed in this visit, and the step's label after ("Continue" or "Finish").
 */
export function NextStepButton({
  slugs,
  label,
  onNext,
  busy = false,
}: {
  /** The step's suggestions: groups' slugs or people's channels. */
  slugs: readonly string[]
  label: string
  onNext: () => void
  /** The onboarding is ending: it waits (aria-disabled). */
  busy?: boolean
}) {
  const t = useTranslations('onboarding')
  const joined = useJoined()
  const picked = slugs.some((slug) => joined.has(slug))
  return (
    <button
      type="button"
      className={picked ? PRIMARY_PILL : QUIET_PILL}
      aria-disabled={busy || undefined}
      onClick={() => !busy && onNext()}
    >
      {picked ? label : t('skipForNow')}
    </button>
  )
}
