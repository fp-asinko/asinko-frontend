import { CheckIcon } from 'lucide-react'
import { type Messages, useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { onboardingHref } from '../lib/onboarding-path'
import type { Loaded, Topic } from '../onboarding.types'
import { ContinueButton } from './continue-button'
import { PRIMARY_PILL, QUIET_PILL } from './pills'

const FIELD = 'topics'

type TranslatedTopic = keyof Messages['onboarding']['topics']

/**
 * Step 1 (specs/onboarding OB-04, OB-05): a GET form with a checkbox per topic, drawn as a chip.
 * It works without JavaScript and the screen reader says "checked" (design § Paso 1). A topic's
 * name comes from `messages/`, or the backend's when there is no translation for its slug (Q4).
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
  const named = useTranslations('onboarding.topics')
  const translated = (slug: string): slug is TranslatedTopic => named.has(slug as TranslatedTopic)
  const nameOf = (topic: Topic) => (translated(topic.slug) ? named(topic.slug) : topic.name)

  return (
    <form method="get" action={`/${locale}/onboarding`} className="flex flex-col gap-6">
      <input type="hidden" name="step" value="groups" />
      <input type="hidden" name="next" value={next} />

      {available.length > 0 ? (
        <fieldset>
          <legend className="sr-only">{t('interests.legend')}</legend>
          <div className="flex flex-wrap gap-2">
            {available.map((topic) => (
              <label
                key={topic.slug}
                className="group inline-flex h-10 tap items-center gap-1.5 rounded-full border border-input px-4 type-action hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <input
                  type="checkbox"
                  name={FIELD}
                  value={topic.slug}
                  defaultChecked={picked.includes(topic.slug)}
                  className="sr-only"
                />
                <CheckIcon aria-hidden className="hidden size-4 group-has-checked:block" />
                {nameOf(topic)}
              </label>
            ))}
          </div>
        </fieldset>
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
