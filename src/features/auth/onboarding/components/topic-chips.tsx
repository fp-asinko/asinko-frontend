import { CheckIcon } from 'lucide-react'
import { type Messages, useTranslations } from 'next-intl'
import type { Topic } from '../onboarding.types'

type TranslatedTopic = keyof Messages['onboarding']['topics']

/**
 * Step 1's topics (specs/onboarding OB-04), on the page and in the modal: a checkbox per topic,
 * drawn as a chip, so the screen reader says "checked" (design § Paso 1). A topic's name comes
 * from `messages/`, or the backend's when there is no translation for its slug (Q4).
 */
export function TopicChips({
  topics,
  picked,
  name,
}: {
  topics: readonly Topic[]
  /** Checked when it shows (coming back from step 2). */
  picked: readonly string[]
  /** The checkboxes' name, for the form around them. */
  name: string
}) {
  const t = useTranslations('onboarding.interests')
  const named = useTranslations('onboarding.topics')
  const translated = (slug: string): slug is TranslatedTopic => named.has(slug as TranslatedTopic)

  return (
    <fieldset>
      <legend className="sr-only">{t('legend')}</legend>
      <div className="flex flex-wrap gap-2">
        {topics.map((topic) => (
          <label
            key={topic.slug}
            className="group inline-flex h-10 tap items-center gap-1.5 rounded-full border border-input px-4 type-action hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="checkbox"
              name={name}
              value={topic.slug}
              defaultChecked={picked.includes(topic.slug)}
              className="sr-only"
            />
            <CheckIcon aria-hidden className="hidden size-4 group-has-checked:block" />
            {translated(topic.slug) ? named(topic.slug) : topic.name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
