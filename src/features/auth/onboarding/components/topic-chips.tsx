import { CheckIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { Topic } from '../onboarding.types'

/**
 * Step 1's topics (specs/onboarding OB-04), on the page and in the modal: a checkbox per topic,
 * drawn as a chip, so the screen reader says "checked" (design § Paso 1). A topic's name is the
 * backend's, in the page's language (P-065, specs/backend-answer-1215 Q3).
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

  return (
    <fieldset>
      <legend className="sr-only">{t('legend')}</legend>
      <div className="flex flex-wrap gap-2">
        {topics.map((topic) => (
          <label
            key={topic.slug}
            className="group inline-flex min-h-10 max-w-full tap items-center gap-1.5 rounded-full border border-input px-4 type-action hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="checkbox"
              name={name}
              value={topic.slug}
              defaultChecked={picked.includes(topic.slug)}
              className="sr-only"
            />
            <CheckIcon aria-hidden className="hidden size-4 group-has-checked:block" />
            {/* The backend's name, in the page's language (P-065, backend-answer-1215 BA-04). */}
            <span className="min-w-0 py-2 wrap-anywhere">{topic.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
