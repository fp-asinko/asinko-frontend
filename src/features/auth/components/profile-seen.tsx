'use client'

import { CheckIcon, LockIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { cn } from '@/lib/utils'

/**
 * How others see you (specs/onboarding OB3-03, R3-12), as the simulation's panel: your card with
 * its photo, name (only the @username with an alias) and Public or Private, what your profile says
 * to a visitor, and what they see of you, the rest locked when it is private. In the modal's dark
 * panel the card goes light, as the site shows it (`panel`); on the page and in a phone, the usual
 * colors. The image is the chosen one (a local blob or the provider's): plain `img`, since
 * next/image does not take a blob.
 */
export function ProfileSeen({
  username,
  displayName,
  avatarUrl,
  isPrivate,
  tone = 'plain',
}: {
  username: string
  /** Null with an alias or without a name. */
  displayName: string | null
  avatarUrl: string | null
  isPrivate: boolean
  tone?: 'panel' | 'plain'
}) {
  const t = useTranslations('auth.preview')
  const id = useId()
  const handle = `@${username || '…'}`
  const panel = tone === 'panel'
  const secondary = panel ? 'text-background/70' : 'text-muted-foreground'
  const seen = [
    { key: displayName ? 'identityReal' : 'identityAlias', open: true },
    { key: 'record', open: !isPrivate },
    { key: 'posts', open: !isPrivate },
    { key: 'network', open: !isPrivate },
  ] as const

  return (
    <figure aria-labelledby={id} className="flex flex-col gap-3.5">
      <figcaption id={id} className={panel ? 'type-section text-muted-foreground' : 'type-action'}>
        {t(isPrivate ? 'labelPrivate' : 'label')}
      </figcaption>
      <div
        className={cn(
          'flex flex-col gap-2 rounded-xl p-3',
          panel ? 'bg-foreground text-background' : 'border border-border bg-background',
        )}
      >
        <div className="flex items-center gap-2.5">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local blob: see above
            <img src={avatarUrl} alt="" className="size-9 shrink-0 rounded-full object-cover" />
          ) : (
            <UserAvatar
              name={username || '?'}
              colorKey={username || 'asinko'}
              size="md"
              className="shrink-0"
            />
          )}
          <p className="flex min-w-0 flex-col">
            <span className="truncate type-small font-bold">{displayName ?? handle}</span>
            {displayName && <span className={cn('truncate type-meta', secondary)}>{handle}</span>}
          </p>
          <span
            className={cn(
              'ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 type-caption font-semibold',
              panel ? 'border-background/25' : 'border-border-strong',
              secondary,
            )}
          >
            {isPrivate && <LockIcon aria-hidden className="size-3" />}
            {t(isPrivate ? 'private' : 'public')}
          </span>
        </div>
        <p
          className={cn(
            'flex min-h-8.5 items-center gap-2 rounded-lg px-2.5 py-1.5 type-meta',
            panel ? 'bg-background/5' : 'bg-surface',
            secondary,
          )}
        >
          {isPrivate && <LockIcon aria-hidden className="size-3.5 shrink-0" />}
          {t(isPrivate ? 'statusPrivate' : 'statusPublic')}
        </p>
      </div>
      <ul className="flex flex-col gap-2 type-small">
        {seen.map((item) => (
          <li
            key={item.key}
            className={cn(
              'flex items-center gap-1.5',
              item.open ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {item.open ? (
              <CheckIcon aria-hidden className="size-3.5 shrink-0" strokeWidth={2.5} />
            ) : (
              <LockIcon aria-hidden className="size-3.5 shrink-0" />
            )}
            {t(`seen.${item.key}`)}
            {!item.open && <span className="sr-only"> {t('hidden')}</span>}
          </li>
        ))}
      </ul>
    </figure>
  )
}
