'use client'

import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { IdentityBanner } from '@/components/molecules/identity-banner'
import { UserAvatar } from '@/components/molecules/user-avatar'

/**
 * How others see you (specs/onboarding OB3-03): the banner, the photo and the name, or only the
 * @username with an alias, as you type. The images are the chosen ones (a local blob or the
 * provider's): plain `img`, since next/image does not take a blob. The caption names the box; the
 * images are decorative.
 */
export function ProfileCardPreview({
  username,
  displayName,
  avatarUrl,
  bannerUrl,
}: {
  username: string
  /** Null with an alias or without a name. */
  displayName: string | null
  avatarUrl: string | null
  bannerUrl: string | null
}) {
  const t = useTranslations('auth.preview')
  const id = useId()
  const handle = `@${username || '…'}`
  const colorKey = username || 'asinko'
  return (
    <figure aria-labelledby={id} className="flex flex-col gap-1.5">
      <figcaption id={id} className="type-meta text-muted-foreground">
        {t('label')}
      </figcaption>
      <div className="overflow-hidden rounded-xl border border-border">
        {bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local blob: see above
          <img src={bannerUrl} alt="" className="aspect-5/1 w-full object-cover" />
        ) : (
          <IdentityBanner colorKey={colorKey} className="aspect-5/1 w-full" />
        )}
        <div className="flex items-end gap-3 px-3 pb-3">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local blob: see above
            <img
              src={avatarUrl}
              alt=""
              className="-mt-6 size-12 rounded-full border-2 border-background object-cover"
            />
          ) : (
            <UserAvatar
              name={username || '?'}
              colorKey={colorKey}
              size="xl"
              className="-mt-6 border-2 border-background"
            />
          )}
          <p className="flex min-w-0 flex-col">
            {displayName && <span className="truncate type-ui font-bold">{displayName}</span>}
            <span className="truncate type-meta text-muted-foreground">{handle}</span>
          </p>
        </div>
      </div>
    </figure>
  )
}
