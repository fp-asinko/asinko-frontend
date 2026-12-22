import { useFormatter, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

/** What can be missing: the steps of "Complete your profile" and "Get your group started". */
export type MissingItem =
  | 'avatar'
  | 'headline'
  | 'bio'
  | 'location'
  | 'links'
  | 'openTo'
  | 'banner'
  | 'images'
  | 'description'
  | 'rules'

/**
 * Under the panel's preview, what is still missing, as a list ("Missing: headline, location and
 * banner"), or that all is there (specs/edit-group-preview EGP-17). It follows the form.
 */
export function EditPanelMissing({
  items,
  className,
}: {
  items: MissingItem[]
  className?: string
}) {
  const t = useTranslations('communities.edit.missing')
  const format = useFormatter()
  return (
    <p className={cn('type-small', className)}>
      {items.length === 0
        ? t('complete')
        : t('line', {
            items: format.list(items.map((item) => t(`items.${item}`))),
          })}
    </p>
  )
}
