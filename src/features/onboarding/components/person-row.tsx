import { useFormatter, useTranslations } from 'next-intl'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { ACCURACY_CLASSES, accuracyTier } from '@/lib/accuracy-tier'
import { cn } from '@/lib/utils'
import type { PersonSuggestion } from '../onboarding.types'
import { MembershipToggle } from './membership-toggle'

/**
 * A suggested person (specs/onboarding OB-09): photo, name or @username, a one-line headline and
 * the accuracy in its tier's color, with the percentage in words too (never color alone). Follow
 * is joining their personal channel, as everywhere on the site.
 */
export function PersonRow({ person }: { person: PersonSuggestion }) {
  const t = useTranslations('onboarding.people')
  const format = useFormatter()
  const accuracy =
    person.accuracyRate === null ? null : format.number(person.accuracyRate, { style: 'percent' })

  return (
    <li className="flex items-center gap-3 border-b py-3 last:border-b-0">
      <UserAvatar
        name={person.displayName ?? person.username}
        colorKey={person.username}
        imageUrl={person.avatarUrl}
        size="md"
        className="shrink-0 rounded-full"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="flex min-w-0 items-center gap-1.5">
          <span className="truncate type-small font-bold">
            {person.displayName ?? person.handle}
          </span>
          {accuracy !== null && person.accuracyRate !== null && (
            <span
              data-tier={accuracyTier(person.accuracyRate)}
              className={cn(
                'shrink-0 rounded-sm px-1.5 py-0.5 text-[0.625rem] font-bold tabular-nums',
                ACCURACY_CLASSES[accuracyTier(person.accuracyRate)],
              )}
            >
              <span aria-hidden>{accuracy}</span>
              <span className="sr-only">{t('accuracy', { value: accuracy })}</span>
            </span>
          )}
        </p>
        {person.displayName && (
          <p className="truncate type-meta text-muted-foreground">{person.handle}</p>
        )}
        {person.headline && (
          <p className="truncate type-small text-muted-foreground">{person.headline}</p>
        )}
      </div>
      <MembershipToggle slug={person.channelSlug} handle={person.handle} kind="follow" />
    </li>
  )
}
