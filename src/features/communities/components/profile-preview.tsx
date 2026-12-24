import { cva, type VariantProps } from 'class-variance-authority'
import { MapPinIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { IdentityBanner } from '@/components/molecules/identity-banner'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { countryName } from '@/lib/countries'
import { cn } from '@/lib/utils'

// A white card with its line on the window's gray panel (specs/edit-windows-light EL-03).
const previewVariants = cva('overflow-hidden rounded-xl border bg-background text-foreground', {
  variants: {
    size: {
      panel: '',
    },
  },
  defaultVariants: { size: 'panel' },
})

/**
 * How the profile being edited will look (specs/edit-group-preview EGP-11): its banner, its round
 * photo, the name, the @username, the headline, where and the bio in three lines. Without a name
 * or a headline, what goes there in gray (EGP-16). Only shows: the photo and the banner change in
 * the form (specs/edit-windows-light EL-06). Only render: what the form has comes in.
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
  // Without them yet, what goes there, in gray (specs/edit-group-preview EGP-16).
  const who = (
    <div className="min-w-0">
      <p
        className={cn(
          'text-[1.0625rem] leading-[1.3] font-extrabold wrap-anywhere',
          !displayName && 'text-muted-foreground',
        )}
      >
        {displayName || t('previewPlaceholder.name')}
      </p>
      <p className="type-meta wrap-anywhere text-muted-foreground">@{username}</p>
      <p className={cn('mt-1 type-small wrap-anywhere', !headline && 'text-muted-foreground')}>
        {headline || t('previewPlaceholder.headline')}
      </p>
    </div>
  )

  return (
    <section aria-label={t('preview')} className={cn(previewVariants({ size }), className)}>
      <div className="relative">
        <IdentityBanner colorKey={username} imageUrl={bannerUrl} className="aspect-5/1 w-full" />
      </div>
      <div className="px-3 pb-3">
        <div className="relative -mt-6 w-fit">
          <UserAvatar
            name={name}
            colorKey={username}
            imageUrl={avatarUrl}
            size="xl"
            className="size-12 border-3 border-background text-base"
          />
        </div>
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
