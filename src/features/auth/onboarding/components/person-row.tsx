'use client'

import { BadgeCheckIcon } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { useJoined } from '@/components/organisms/join'
import { ACCURACY_CLASSES, accuracyTier } from '@/lib/accuracy-tier'
import { cn } from '@/lib/utils'
import { reasonFor } from '../lib/suggestions'
import { MIN_RESOLVED_THESES } from '../onboarding.constants'
import type { PersonSuggestion } from '../onboarding.types'
import { MembershipRow } from './membership-row'

const CHIP = 'shrink-0 rounded-sm px-1.5 py-0.5 text-[0.625rem] font-bold tabular-nums'

/**
 * A suggested person (specs/onboarding OB3-15): photo, name (only @username with an alias), the
 * "LinkedIn" badge, the accuracy in context ("79% accuracy · 212 theses", or "New" with few
 * resolved) and why they are suggested. The whole row follows them: joining their personal
 * channel, as everywhere on the site.
 */
export function PersonRow({ person }: { person: PersonSuggestion }) {
  const t = useTranslations('onboarding.people')
  const format = useFormatter()
  const joined = useJoined()
  const rate = person.resolvedTheses >= MIN_RESOLVED_THESES ? person.accuracyRate : null
  const accuracy = rate === null ? null : format.number(rate, { style: 'percent' })
  const reason = reasonFor(
    person,
    person.communities.filter((slug) => joined.has(slug)),
  )

  return (
    <MembershipRow
      slug={person.channelSlug}
      handle={person.handle}
      kind="follow"
      avatar={
        <UserAvatar
          name={person.displayName ?? person.username}
          colorKey={person.username}
          imageUrl={person.avatarUrl}
          size="md"
          className="size-10 shrink-0 rounded-full"
        />
      }
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="truncate type-small font-bold">{person.displayName ?? person.handle}</span>
        {person.verified && (
          <span className="inline-flex h-4.5 shrink-0 items-center gap-0.5 rounded-full bg-muted px-1.5 text-[0.625rem] font-semibold">
            <BadgeCheckIcon aria-hidden className="size-3" />
            <span aria-hidden>{t('linkedin')}</span>
            <span className="sr-only">{t('verified')}</span>
          </span>
        )}
      </span>{' '}
      <span className="flex items-center gap-1.5 type-meta text-muted-foreground">
        {accuracy !== null && rate !== null ? (
          <>
            <span
              aria-hidden
              data-tier={accuracyTier(rate)}
              className={cn(CHIP, ACCURACY_CLASSES[accuracyTier(rate)])}
            >
              {accuracy}
            </span>
            <span aria-hidden>{t('theses', { count: person.resolvedTheses })}</span>
            <span className="sr-only">
              {t('accuracyFull', { accuracy, count: person.resolvedTheses })}
            </span>
          </>
        ) : (
          <>
            <span aria-hidden className={cn(CHIP, 'bg-muted text-foreground')}>
              {t('new')}
            </span>
            <span aria-hidden>{t('resolved', { count: person.resolvedTheses })}</span>
            <span className="sr-only">{t('newFull', { count: person.resolvedTheses })}</span>
          </>
        )}
      </span>{' '}
      {reason && (
        <span className="truncate type-meta text-muted-foreground">
          {reason.kind === 'shared'
            ? t('sharedGroup', { group: `#${reason.group}` })
            : reason.groups.length === 2
              ? t('mainGroups', { first: `#${reason.groups[0]}`, second: `#${reason.groups[1]}` })
              : t('mainGroup', { first: `#${reason.groups[0]}` })}
        </span>
      )}
    </MembershipRow>
  )
}
