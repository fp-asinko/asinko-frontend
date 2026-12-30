import { CircleHelpIcon, PlusIcon, Share2Icon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { BackButton } from '@/components/molecules/back-button'
import { ComingSoon } from '@/components/molecules/coming-soon'
import { ShareButton } from '@/components/molecules/share-button'
import { IdentityBanner } from '@/components/molecules/identity-banner'
import { ComposeTrigger } from '@/components/organisms/compose'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { cn } from '@/lib/utils'
import type { CommunityPage, ProfileDetails } from '../communities.types'
import { CommunityActions, HeaderMoreMenu } from './community-actions'
import { MemberCount } from './community-stats'
import { ProfileMarks } from './profile-marks'
import { ProfileAbout } from './profile-about'
import { pageImageRoute } from '@/lib/share-image/share-metadata'

/**
 * A profile's client parts, built by CommunityTop (community-top.tsx): imported here they would
 * travel to every group's page, which renders this header too (JS budget, seo.md).
 */
export type ProfileParts = {
  /** "Edit profile", on your own (specs/profile-edit PE-01). */
  edit?: ReactNode
  /** Headline, location and links (specs/profile-presentation). */
  intro: ReactNode
  /** Followers and following (specs/profile-aside PA-02). */
  stats: ReactNode
  /** "Open to" (specs/profile-showcase). */
  openTo: ReactNode
  /** The founder's dot, only on a founder's profile (specs/founder-badge). */
  founder?: ReactNode
  /** "Message", by Follow on someone else's (specs/direct-messages DM-26). */
  message?: ReactNode
}

/**
 * The top of a community page, as the prototype (specs/community-pages § 1, measured on its
 * $NVDA view): the banner spans the whole center column, edge to edge up to the right column's
 * separator, square; the avatar (56px, white ring) sits on its bottom edge; title, name and
 * members go under it with the content's 16px gutter, then a divider. Mobile first: the actions
 * drop under the title when they do not fit. A profile (§ 12) titles with its display name, adds
 * its marks, its presentation (headline, location and links, specs/profile-presentation), stats and
 * "Ask", and follows instead of joining (none on your own profile: there, "Edit profile").
 */
export function CommunityHeader({
  page,
  profile,
  profileParts,
}: {
  page: CommunityPage
  profile?: ProfileDetails
  /** With `profile`, its client parts (CommunityTop). */
  profileParts?: ProfileParts
}) {
  const t = useTranslations('communities')
  // A group's # much smaller and in gray, the name the protagonist (specs/byline-handles BH-03);
  // one string for assistive tech, "#crypto". An asset keeps its $, a profile its name (Q1).
  const title =
    profile?.displayName ??
    (page.kind === 'group' ? (
      <>
        <span className="mr-0.5 align-baseline text-[0.75em] font-semibold text-muted-foreground">
          {page.handle.slice(0, 1)}
        </span>
        {page.handle.slice(1)}
      </>
    ) : (
      page.handle
    ))
  const subtitle = profile ? (profile.displayName ? page.handle : null) : page.subtitle
  const founder = profile ? profileParts?.founder : undefined
  const description = profile ? profile.bio : page.description
  const sharePath = profile ? `/user/${encodeURIComponent(profile.username)}` : page.path
  // Anyone posts in a group or an asset; in a profile, only its owner (PC-03).
  const canPost = !profile || profile.isSelf

  return (
    <header className="border-b px-4 pb-4 sm:px-0">
      {/* Rounded, as Reddit's. On phones it sits inside the 16px gutter, so its corners don't
          touch the screen's edge; from sm it bleeds over the main's padding (sm:-mx-4). */}
      <div className="relative sm:-mx-4">
        <IdentityBanner
          colorKey={page.slug}
          imageUrl={profile?.bannerUrl ?? page.bannerUrl}
          className="aspect-5/1 w-full rounded-md"
          // 5:1 at every size, as it is cropped (specs/edit-group-preview EGP-10).
          sizes="(min-width: 1024px) 1080px, 100vw"
        />
        <BackButton to="home" className="absolute top-2.5 left-3" />
      </div>
      <UserAvatar
        name={page.handle}
        colorKey={page.slug}
        imageUrl={profile?.avatarUrl ?? page.avatarUrl}
        size="xl"
        className={cn(
          'relative -mt-7 size-14 border-3 border-background text-base',
          page.kind === 'user' ? 'rounded-full' : 'rounded-xl',
        )}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          {/* relative: on a phone, the founder's bubble lines up with the name (FounderMark). */}
          <div className="relative flex flex-wrap items-center gap-x-2 gap-y-1">
            {/* Loose classes, not type-page-title: the prototype's title is 800 (design-system.md). */}
            {/* A founder's dot ends the name, as the logo's (specs/founder-badge); the heading is
                named by the name alone. */}
            <h1
              aria-labelledby={founder ? 'page-title' : undefined}
              className="text-[1.375rem] leading-[1.3] font-extrabold wrap-anywhere"
            >
              {founder ? <span id="page-title">{title}</span> : title}
              {founder}
            </h1>
            {profile && <ProfileMarks profile={profile} />}
          </div>
          {subtitle && <p className="type-meta text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canPost && (
            // As Reddit's "Create post": the page to create one, with this community chosen
            // (specs/submit-page SU-02).
            <ComposeTrigger
              community={page.slug}
              className="inline-flex h-8 tap items-center gap-1.5 rounded-full bg-muted px-3.5 type-action outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <PlusIcon aria-hidden className="size-4" />
              {t('createPost')}
            </ComposeTrigger>
          )}
          {/* Your own profile: edit it where others follow (specs/profile-edit PE-01). */}
          {profile?.isSelf && profileParts?.edit}
          {!profile?.isSelf && (
            <CommunityActions
              slug={page.slug}
              handle={page.handle}
              membership={page.viewerMembership}
              appearance="check"
              variant={profile ? 'user' : 'community'}
            />
          )}
          {profile && !profile.isSelf && profileParts?.message}
          {/* Share the page, as Reddit's (specs/profile-aside PA-04): here, by the actions, the same
              in phones and desktop; in the right column it would travel twice. Groups and assets
              too: the three headers alike (PO, 2026-10-28). */}
          <ShareButton
            href={sharePath}
            share={{
              kind: profile ? 'profile' : page.kind === 'asset' ? 'asset' : 'group',
              text: profile ? `@${profile.username}` : page.handle,
              // The card other apps will show (specs/share-cards SC-14, SC-17, SC-18).
              preview: pageImageRoute(sharePath),
            }}
            aria-label={
              profile ? t('profile.share') : t(page.kind === 'asset' ? 'shareAsset' : 'shareGroup')
            }
            className="inline-flex size-8 tap items-center justify-center rounded-full bg-muted outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4"
          >
            <Share2Icon aria-hidden />
          </ShareButton>
          {/* The favorite mark and a moderator's tools, folded (specs/header-actions HA-02): they
              open the windows of the providers above, on a moderator's group page. */}
          {!profile?.isSelf && (
            <HeaderMoreMenu
              slug={page.slug}
              handle={page.handle}
              membership={page.viewerMembership}
              favorite={page.viewerIsFavorite}
            />
          )}
        </div>
      </div>
      {/* Under the name and the actions, the whole width: a long headline never squeezes them. */}
      {profile && profileParts?.intro}
      {/* A person's About clamps at three lines (specs/profile-showcase PS-04). */}
      {description &&
        (profile ? (
          <ProfileAbout text={description} />
        ) : (
          // The user's own text: long words wrap at 360px and its line breaks stay (PE-07).
          <p className="mt-2 type-ui wrap-anywhere whitespace-pre-line text-muted-foreground">
            {description}
          </p>
        ))}
      {profile ? (
        profileParts?.stats
      ) : (
        <MemberCount
          count={page.memberCount}
          slug={page.slug}
          handle={page.handle}
          className="mt-3"
        />
      )}
      {profile && (
        <div className="mt-3">
          <ComingSoon
            label={t('profile.ask', { name: profile.displayName ?? page.handle })}
            className="inline-flex h-8 tap items-center gap-1.5 rounded-full border px-3 type-action"
          >
            <CircleHelpIcon aria-hidden className="size-3.5" />
            {t('profile.ask', { name: profile.displayName ?? page.handle })}
          </ComingSoon>
        </div>
      )}
      {profile && profileParts?.openTo}
    </header>
  )
}
