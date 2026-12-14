import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { onboardingHref } from '../lib/onboarding-path'
import type { Loaded, Topic } from '../onboarding.types'
import { ContinueButton } from './continue-button'
import { PRIMARY_PILL, QUIET_PILL } from './pills'
import { TopicChips } from './topic-chips'

const FIELD = 'topics'

/**
 * Step 1 (specs/onboarding OB-04, OB-05): a GET form with the topics' chips, so it works without
 * JavaScript (design § Paso 1).
 */
export function InterestsStep({
  topics,
  picked,
  next,
}: {
  topics: Loaded<Topic[]>
  /** The topics already in the URL (coming back from step 2). */
  picked: readonly string[]
  next: string
}) {
  const t = useTranslations('onboarding')
  const locale = useLocale()
  const available = topics.ok ? topics.data : []

  return (
    <form method="get" action={`/${locale}/onboarding`} className="flex flex-col gap-6">
      <input type="hidden" name="step" value="groups" />
      <input type="hidden" name="next" value={next} />

      {available.length > 0 ? (
        <TopicChips topics={available} picked={picked} name={FIELD} />
      ) : (
        <p role="status" className="type-ui text-muted-foreground">
          {t('interests.failed')}
        </p>
      )}

      <div className="flex items-start justify-between gap-3">
        <Link href={onboardingHref('groups', { next })} className={`${QUIET_PILL} -ml-3`}>
          {t('skip')}
        </Link>
        {available.length > 0 ? (
          <ContinueButton
            label={t('continue')}
            hint={t('interests.pickOne')}
            field={FIELD}
            initialCount={
              picked.filter((slug) => available.some((each) => each.slug === slug)).length
            }
          />
        ) : (
          <Link href={onboardingHref('groups', { next })} className={PRIMARY_PILL}>
            {t('continue')}
          </Link>
        )}
      </div>
    </form>
  )
}
