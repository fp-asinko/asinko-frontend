import { cva, type VariantProps } from 'class-variance-authority'
import { ArrowUpRightIcon, CheckIcon, ListIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { IdentityBanner } from '@/components/molecules/identity-banner'
import { UserAvatar } from '@/components/molecules/user-avatar'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * The avatar's initials without a name yet: "#" (specs/community-create CG-17). UserAvatar drops
 * a leading # (a group's handle), so it takes two.
 */
export const NO_NAME = '##'

// Its own text color: it may sit on a dark panel (specs/edit-group-preview EGP-03).
const previewVariants = cva('overflow-hidden rounded-xl border bg-background text-foreground', {
  variants: {
    size: {
      full: '',
      // The edit window's dark panel (specs/edit-group-preview): the panel says what it is.
      panel: 'border-0',
      // Phones, over the form (specs/edit-group-preview EGP-04): one row, no banner.
      compact: 'flex items-start gap-3 p-3',
    },
  },
  defaultVariants: { size: 'full' },
})

/** Decorative: how its creator or moderator sees the membership, the ✓ (header-actions HA-01b). */
function MemberCheck() {
  return (
    <span
      aria-hidden
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-muted"
    >
      <CheckIcon className="size-4" />
    </span>
  )
}

/**
 * How the group being created or edited will look (specs/community-create CG-08,
 * specs/edit-group-preview): its banner (or the color its handle gives it), its square photo, the
 * handle as the title, the name and the description in three lines, and the ✓ of a member. Under
 * them, as its page's details, the rules in four lines and the website's domain. `compact` is a
 * single row (photo, handle, name and two lines of description). Only render: what the form has
 * comes in.
 */
export function GroupPreview({
  handle,
  name,
  description,
  rules = '',
  website = null,
  avatarUrl,
  bannerUrl,
  size,
  className,
  bannerAction,
  avatarAction,
}: {
  handle: string
  name: string
  description: string
  rules?: string
  /** The website's domain, only when it is a valid link. */
  website?: string | null
  avatarUrl: string | null
  bannerUrl: string | null
  className?: string
  /** Over the banner and the photo, in the panel: their cameras (specs/edit-group-preview EGP-13). */
  bannerAction?: ReactNode
  avatarAction?: ReactNode
} & VariantProps<typeof previewVariants>) {
  const t = useTranslations('createGroup.preview')
  // Without a handle yet, the color of a placeholder: it changes once one is typed.
  const colorKey = handle || 'your-group'
  const title = (
    <p
      className={cn(
        'text-[1.0625rem] leading-[1.3] font-extrabold wrap-anywhere',
        !handle && 'text-muted-foreground',
      )}
    >
      <span className="mr-0.5 text-[0.75em] font-semibold text-muted-foreground">#</span>
      {handle || t('placeholder')}
    </p>
  )

  if (size === 'compact')
    return (
      <section aria-label={t('label')} className={cn(previewVariants({ size }), className)}>
        <UserAvatar
          name={name || NO_NAME}
          colorKey={colorKey}
          imageUrl={avatarUrl}
          size="lg"
          className="size-10 rounded-lg"
        />
        <div className="min-w-0 flex-1">
          {title}
          {name && <p className="type-meta wrap-anywhere text-muted-foreground">{name}</p>}
          {description && (
            <p className="mt-1 line-clamp-2 type-meta wrap-anywhere whitespace-pre-line text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        <MemberCheck />
      </section>
    )

  return (
    <section aria-label={t('label')} className={cn(previewVariants({ size }), className)}>
      {size !== 'panel' && (
        <p aria-hidden className="px-3 pt-2.5 pb-2 type-section text-muted-foreground">
          {t('label')}
        </p>
      )}
      <div className="relative">
        <IdentityBanner colorKey={colorKey} imageUrl={bannerUrl} className="aspect-5/1 w-full" />
        {bannerAction}
      </div>
      <div className="px-3 pb-3">
        <div className="relative -mt-6 w-fit">
          <UserAvatar
            name={name || NO_NAME}
            colorKey={colorKey}
            imageUrl={avatarUrl}
            size="xl"
            className="size-12 rounded-xl border-3 border-background text-base"
          />
          {avatarAction}
        </div>
        <div className="mt-1.5 flex items-start justify-between gap-2">
          <div className="min-w-0">
            {title}
            {name && <p className="type-meta wrap-anywhere text-muted-foreground">{name}</p>}
          </div>
          <MemberCheck />
        </div>
        {description && (
          <p className="mt-2 line-clamp-3 type-small wrap-anywhere whitespace-pre-line text-muted-foreground">
            {description}
          </p>
        )}
        {(rules || website) && (
          <div className="mt-3 border-t pt-3">
            {rules && (
              <>
                <p className="flex items-center gap-1.5 type-action">
                  <ListIcon aria-hidden className="size-3.5 text-muted-foreground" />
                  {t('rules')}
                </p>
                <p className="mt-1 line-clamp-4 type-small wrap-anywhere whitespace-pre-line text-muted-foreground">
                  {rules}
                </p>
              </>
            )}
            {website && (
              // Not a link: a preview of the pill, as the group's page will have it.
              <span
                className={cn(
                  'flex w-fit max-w-full items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 type-action text-muted-foreground',
                  rules && 'mt-3',
                )}
              >
                <span className="truncate">{website}</span>
                <ArrowUpRightIcon aria-hidden className="size-3.5 shrink-0" />
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
