'use client'

import { CheckIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useMembership } from '../hooks/use-membership'

/**
 * A suggested group or person whose whole row joins or follows it, and undoes it (specs/onboarding
 * OB3-11, OB3-15): a toggle button (`aria-pressed`) named "Join #macro", with what the row shows as
 * its description. "Joined" with its ✓ on the right says it too. Not a link: opening the group
 * would leave the onboarding halfway.
 */
export function MembershipRow({
  slug,
  handle,
  kind,
  avatar,
  children,
}: {
  /** The group's slug, or the person's personal channel. */
  slug: string
  /** #macro or @maria: the button's name says who. */
  handle: string
  kind: 'join' | 'follow'
  avatar: ReactNode
  /** The row's lines: its name and what it says about itself. */
  children: ReactNode
}) {
  const t = useTranslations('join')
  const actions = useTranslations('communities.actions')
  const { member, pending, error, lastJoin, toggle } = useMembership(slug)
  const detailsId = useId()
  const follow = kind === 'follow'

  return (
    <li className="relative">
      <button
        type="button"
        aria-pressed={member}
        aria-disabled={pending || undefined}
        aria-label={t(follow ? 'followFor' : 'labelFor', { handle })}
        aria-describedby={detailsId}
        onClick={toggle}
        className="flex w-full tap items-center gap-3 rounded-xl p-2 text-left outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-wait aria-disabled:active:scale-100 aria-pressed:bg-surface"
      >
        {avatar}
        <span id={detailsId} className="flex min-w-0 flex-1 flex-col gap-0.5">
          {children}
        </span>
        <span
          aria-hidden
          className={cn(
            'inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3.5 type-action',
            member ? 'bg-muted text-foreground' : 'bg-primary text-primary-foreground',
          )}
        >
          {member && <CheckIcon className="size-3.5 motion-safe:animate-check-in" />}
          {member ? actions(follow ? 'following' : 'joined') : t(follow ? 'follow' : 'label')}
        </span>
      </button>
      {error && (
        <p role="alert" className="px-2 pb-2 type-meta text-destructive">
          {lastJoin && !follow ? t('error') : actions('error')}
        </p>
      )}
    </li>
  )
}
