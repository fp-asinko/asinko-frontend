import type { ReactNode } from 'react'
import { useFormatter, useNow, useTranslations } from 'next-intl'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { JoinButton } from '@/components/organisms/join'
import { Link } from '@/i18n/navigation'
import { joinCommunity } from '@/lib/communities/join-community.action'
import { previewProps } from '@/lib/communities/preview'
import { cn } from '@/lib/utils'
import type { Author, CardCommunity } from '../feed.types'
import { liveAuthor } from '../lib/authors'
import { ACCURACY_CLASSES, accuracyTier } from '@/lib/accuracy-tier'

/**
 * Header of a card, the group first as on Reddit (specs/community-first § 1):
 *
 *   [AC] #acciones · 13 h ago        (Join)
 *        @jeppe 85 %
 *
 * A post in a user's personal channel has no group: one line with the author's photo. A system
 * item shows "Asinko". Users have no link until profiles exist (Q4). Hovering the header lifts the
 * avatar and rings the chip (FC-10); without motion only the ring.
 */
export function CardByline({
  author,
  community,
  publishedAt,
  titleId,
  edited = false,
  canJoin = true,
  badge,
  linked = true,
  accuracy: accuracyDisplay = 'chip',
}: {
  /**
   * The accuracy in words, "68 % accuracy rate", not "68%": a thesis's, whose author's record is
   * part of the bet (specs/thesis-identity TI-08).
   */
  accuracy?: 'chip' | 'words'
  /** false in a preview (specs/submit-tools ST-01): the same names, as text; nothing leads away. */
  linked?: boolean
  author: Author | null
  community: CardCommunity | null
  publishedAt: string
  /** The card title: the focus goes there when the join button disappears (CF-14). */
  titleId: string
  edited?: boolean
  /** false for a deleted card (CF-05). */
  canJoin?: boolean
  /** Shown before the join button: the POLL badge. */
  badge?: ReactNode
}) {
  const t = useTranslations('feed.card')
  const format = useFormatter()
  const now = useNow()
  const group = community && !community.personal ? community : null
  const join = group && canJoin && group.viewerIsMember !== true ? group : null
  const person = liveAuthor(author)
  // A deleted account (BR-02): its own words, never its `del_…` name; a system item, "Asinko".
  const authorName = author?.deleted ? t('deletedAccount') : person ? person.handle : t('system')
  const accuracy =
    person?.accuracyRate != null
      ? {
          tier: accuracyTier(person.accuracyRate),
          value: format.number(person.accuracyRate, { style: 'percent' }),
        }
      : null

  // A thesis's author with too few resolved theses for a rate (the backend sends null under 5,
  // P-045): a gray pill that says they are new, the shape of the tier's, without its color
  // (specs/backend-answer-1125 BB-06, PO 2026-12-06). A post's chip says nothing then, as before.
  const notEnough = !accuracy && person && accuracyDisplay === 'words' && (
    <span className="shrink-0 rounded-full bg-muted px-1.5 type-caption font-bold">
      {t('accuracyNew')}
    </span>
  )

  const chip = accuracy ? (
    <span
      data-tier={accuracy.tier}
      className={cn(
        'shrink-0 font-bold tabular-nums',
        // In words, a whole phrase: 11px, not the chip's 10px.
        accuracyDisplay === 'words'
          ? 'rounded-full px-1.5 type-caption'
          : 'rounded-sm px-1 text-[0.625rem]',
        ACCURACY_CLASSES[accuracy.tier],
      )}
    >
      <span aria-hidden>
        {accuracyDisplay === 'words'
          ? t('accuracyWords', { value: accuracy.value })
          : accuracy.value}
      </span>
      <span className="sr-only">{t('accuracy', accuracy)}</span>
    </span>
  ) : (
    notEnough
  )

  return (
    <div className="flex min-w-0 items-center gap-2">
      <UserAvatar
        // A deleted account: a gray circle, without initials (BR-02).
        name={group ? group.handle : author?.deleted ? '' : authorName}
        colorKey={group ? group.slug : authorName}
        imageUrl={group ? group.avatarUrl : person?.avatarUrl}
        tone={!group && author?.deleted ? 'neutral' : 'identity'}
        // The same 32px for a group (square, beside its two lines) and a person (round, beside one),
        // as Reddit's post header: no jump in size from one card to the next (PO, 2026-10-09).
        size="md"
        className={cn('size-8 text-[0.6875rem]', group && 'rounded-md')}
      />
      <div className="min-w-0 flex-1">
        <div className="flex min-h-6 min-w-0 items-center gap-x-1.25 type-meta text-muted-foreground">
          {group ? (
            <GroupName group={group} linked={linked} />
          ) : (
            <>
              <AuthorName
                author={author}
                fallback={authorName}
                linked={linked}
                className="font-bold text-foreground"
              />
              {chip}
            </>
          )}
          <span aria-hidden>·</span>
          <time dateTime={publishedAt} className="shrink-0 whitespace-nowrap">
            {format.relativeTime(new Date(publishedAt), now)}
          </time>
          {edited && (
            <>
              <span aria-hidden>·</span>
              <span className="shrink-0">{t('edited')}</span>
            </>
          )}
        </div>
        {group && (
          // CF-02: the author in second place, smaller (11px) and without a photo.
          <div className="flex min-w-0 items-center gap-x-1.25 text-[0.6875rem] leading-4 text-muted-foreground">
            <AuthorName author={author} fallback={authorName} linked={linked} />
            {chip}
          </div>
        )}
      </div>
      {/* Join and badge in one block, centered on the header: join first, a faint rule, and the
          badge on the right edge (PO, 2026-10-29). */}
      <div className="flex shrink-0 items-center gap-3">
        {join && (
          <JoinButton
            slug={join.slug}
            handle={join.handle}
            action={joinCommunity}
            focusFallbackId={titleId}
          />
        )}
        {join && badge && <span aria-hidden data-separator className="h-4 w-px bg-border" />}
        {badge}
      </div>
    </div>
  )
}

/** The group's handle, a link to its page with its hover card (specs/mention-preview MP-01). */
export function GroupName({ group, linked }: { group: CardCommunity; linked: boolean }) {
  const className = 'inline-flex min-h-6 min-w-0 items-center type-ui font-bold text-foreground'
  // A group by its name alone, "crypto" (specs/byline-handles BH-01); an asset keeps its $ in gray,
  // the known way to write a ticker (Q1). Both inside one span: as two flex items the browser
  // would name the link "$ BTC", with a space.
  const name =
    group.kind === 'asset' ? (
      <span className="truncate">
        <span className="font-normal text-muted-foreground">{group.handle.slice(0, 1)}</span>
        {group.handle.slice(1)}
      </span>
    ) : (
      <span className="truncate">{group.slug}</span>
    )
  if (!linked) return <span className={className}>{name}</span>
  return (
    <Link
      href={group.path}
      {...previewProps(group.kind, group.slug)}
      className={cn(className, 'hover:underline')}
    >
      {name}
    </Link>
  )
}

/**
 * The author by their username, without the @ (specs/byline-handles BH-01), a link to the profile;
 * a system item ("Asinko") has none.
 */
export function AuthorName({
  author,
  fallback,
  linked = true,
  className,
}: {
  author: Author | null
  fallback: string
  linked?: boolean
  className?: string
}) {
  const person = liveAuthor(author)
  if (!person || !linked) {
    return <span className={cn('min-w-0 truncate', className)}>{person?.username ?? fallback}</span>
  }
  return (
    // pb-2 -mb-2: a 24px target (WCAG 2.5.8) on a 16px line, without moving it. Only downwards,
    // over the header's bottom margin: upwards it would overlap the group's link (axe).
    <Link
      href={person.path}
      {...previewProps('user', person.username)}
      className={cn('-mb-2 inline-block min-w-0 truncate pb-2 hover:underline', className)}
    >
      {person.username}
    </Link>
  )
}
