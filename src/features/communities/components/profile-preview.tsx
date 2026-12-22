import { cva, type VariantProps } from 'class-variance-authority'
import { MapPinIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { IdentityBanner } from '@/components/molecules/identity-banner'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { countryName } from '@/lib/countries'
import { cn } from '@/lib/utils'

// Its own text color: it sits on the window's dark panel (specs/edit-group-preview EGP-11).
const previewVariants = cva('overflow-hidden rounded-xl bg-background text-foreground', {
  variants: {
    size: {
      panel: '',
      // Phones, over the form: one row, no banner (the image editor below shows it).
      compact: 'flex items-center gap-3 border p-3',
    },
  },
  defaultVariants: { size: 'panel' },
})

/**
 * How the profile being edited will look (specs/edit-group-preview EGP-11): its banner, its round
 * photo, the name (or the @username without one), the @username, the headline, where and the bio
 * in three lines. `compact` is one row: the photo, the name, the @username and the headline. Only
 * render: what the form has comes in.
 */
export function ProfilePreview({
  username,
  displayName,
  headline,
  city,
  countryCode,
  bio,
  avatarUrl,
  bannerUrl,
  size,
  className,
}: {
  username: string
  displayName: string
  headline: string
  city: string
  countryCode: string
  bio: string
  avatarUrl: string | null
  bannerUrl: string | null
  className?: string
} & VariantProps<typeof previewVariants>) {
  const t = useTranslations('communities.edit')
  const locale = useLocale()
  const name = displayName || `@${username}`
  const place = [city, countryCode ? countryName(countryCode, locale) : null]
    .filter(Boolean)
    .join(', ')
  const who = (
    <div className="min-w-0">
      <p className="text-[1.0625rem] leading-[1.3] font-extrabold wrap-anywhere">{name}</p>
      {displayName && <p className="type-meta wrap-anywhere text-muted-foreground">@{username}</p>}
      {headline && <p className="mt-1 type-small wrap-anywhere">{headline}</p>}
    </div>
  )

  if (size === 'compact')
    return (
      <section aria-label={t('preview')} className={cn(previewVariants({ size }), className)}>
        <UserAvatar
          name={name}
          colorKey={username}
          imageUrl={avatarUrl}
          size="lg"
          className="size-10"
        />
        {who}
      </section>
    )

  return (
    <section aria-label={t('preview')} className={cn(previewVariants({ size }), className)}>
      <IdentityBanner colorKey={username} imageUrl={bannerUrl} className="aspect-5/1 w-full" />
      <div className="px-3 pb-3">
        <UserAvatar
          name={name}
          colorKey={username}
          imageUrl={avatarUrl}
          size="xl"
          className="relative -mt-6 size-12 border-3 border-background text-base"
        />
        <div className="mt-1.5">{who}</div>
        {place && (
          <p className="mt-2 flex items-center gap-1 type-meta text-muted-foreground">
            <MapPinIcon aria-hidden className="size-3.5 shrink-0" />
            <span className="wrap-anywhere">{place}</span>
          </p>
        )}
        {bio && (
          <p className="mt-2 line-clamp-3 type-small wrap-anywhere whitespace-pre-line text-muted-foreground">
            {bio}
          </p>
        )}
      </div>
    </section>
  )
}
