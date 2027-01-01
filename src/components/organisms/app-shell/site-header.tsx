import { PlusIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { HoverHint } from '@/components/molecules/hover-hint'
import { AccountButtons, SignedInOnly, SignedOutOnly } from '@/components/organisms/auth-gate'
import { ComposeTrigger } from '@/components/organisms/compose'
import { AsinkoLogo } from '@/components/ui/asinko-logo'
import { Link } from '@/i18n/navigation'
import { MoreMenu } from './more-menu'
import { ProfileMenu } from './profile-menu'

/*
 * Top bar, minimal like Reddit's (specs/header-refresh): logo · search over the feed · actions.
 * From lg the bar uses the shell's grid (left 272 | center + right 300, centered together), so the
 * search sits right over the feed column at any width (HR-01); the actions stay at the window's
 * right edge, over the right column. Between md and lg (no right column) the row is a plain flex,
 * so the search shrinks instead of running into the actions.
 * Language and dark mode live in "⋯" (HR-03). The search comes from the layout (specs/search): the
 * pill from md and the magnifier below it.
 * Notifications opens their panel, with how many are unread (specs/notifications-center NC-01, NC-02). Profile takes you to your own page (HR-02, since specs/profile-track-record). Without a session the actions are Sign up and Log in (G-02, HR-02).
 * "+ Create" stays at hand from md, at every scroll, and opens the editor in a window over the page,
 * as X's "Post" (specs/post-create-detail PC-01); without a session it is not there (PO, 2026-10-21).
 */
export function SiteHeader({
  menu,
  profileName = null,
  profileAvatarUrl = null,
  bell,
  search,
  searchIcon,
  messages,
  version,
}: {
  menu: ReactNode
  /** The viewer's username: their photo opens the account menu (specs/profile-menu). */
  profileName?: string | null
  /** The viewer's photo, in place of the profile icon when they have one (HR-02). */
  profileAvatarUrl?: string | null
  /** The notifications' bell, which opens their panel (specs/notifications-center). */
  bell?: ReactNode
  /** The search's pill, over the feed (specs/search SR-01). */
  search?: ReactNode
  /** The search's magnifier, below md: opens the full screen (SR-05). */
  searchIcon?: ReactNode
  /**
   * The direct messages' icon, with a session (specs/direct-messages DM-01): by the bell from md,
   * by the magnifier below it (the bottom bar is full).
   */
  messages?: { top: ReactNode; mobile: ReactNode }
  /** The version that runs: "beta 0.4.0" by the logo (specs/beta BT-01 to BT-05). */
  version?: string
}) {
  const t = useTranslations('common')

  return (
    <header
      // Its controls never scroll the page when focused (globals.css: scroll-padding).
      data-site-header
      className="sticky top-0 z-40 border-b bg-header/92 pt-[env(safe-area-inset-top)] backdrop-blur-xl reduced-transparency:bg-header reduced-transparency:backdrop-blur-none"
    >
      <div className="flex h-15 items-center gap-1 px-2 md:gap-2 md:px-4 lg:relative lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-0 lg:px-0">
        <div className="flex shrink-0 items-center md:w-60 lg:w-auto lg:px-4">
          {menu}
          {/* What each control does, under it on hover (PO, 2026-10-27). */}
          {/* Text, not part of the logo's link: read after it (BT-04). Under the logo on phones,
              where a guest's bar has no room for it beside (BT-03); beside it from md. */}
          {/* A gray pill, like the welcome's (Juan, 2027-01-01), on the letters' line from md:
              baseline, not centered (Juan, 2026-12-31). */}
          <div className="relative flex items-center md:items-baseline">
            <HoverHint label={t('hints.home')} side="bottom" align="start">
              {/* From md the logo starts where the left column's content does: 28px from the edge
                  (specs/sidebar-toggle SL-15, Juan 2026-12-30). */}
              <Link
                href="/"
                className="flex min-h-11 shrink-0 items-center rounded-lg px-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:px-3"
              >
                <AsinkoLogo label={t('logo')} />
              </Link>
            </HoverHint>
            {version && (
              <span className="pointer-events-none absolute top-8.5 left-1 rounded-full bg-muted px-1.5 py-0.5 text-[11px] leading-none whitespace-nowrap text-muted-foreground italic md:pointer-events-auto md:static md:px-2 md:type-meta">
                {t('beta', { version })}
              </span>
            )}
          </div>
        </div>

        {/* Mirrors the shell's center: the main column (sm:px-4, max 780px) and the right one. */}
        <div className="hidden min-w-0 flex-1 md:flex lg:justify-center">
          <div className="flex min-w-0 flex-1 justify-center lg:max-w-195 lg:px-4">
            <div className="flex w-full max-w-140 flex-col">{search}</div>
          </div>
          <div aria-hidden className="hidden w-75 shrink-0 lg:block" />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1 lg:absolute lg:inset-y-0 lg:right-4">
          {searchIcon && (
            <span className="md:hidden">
              <HoverHint label={t('hints.search')} side="bottom">
                {searchIcon}
              </HoverHint>
            </span>
          )}
          {messages && <span className="md:hidden">{messages.mobile}</span>}
          {/* Only with a session (PO, 2026-10-21): without one, Sign up and Log in say the way in. */}
          <SignedInOnly>
            <ComposeTrigger className="hidden h-10 tap items-center gap-1.5 rounded-full bg-muted pr-4 pl-3 type-action text-foreground outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50 md:inline-flex">
              <PlusIcon aria-hidden className="size-4.5" />
              {t('nav.create')}
            </ComposeTrigger>
          </SignedInOnly>
          <AccountButtons>
            {/* With a session: notifications and profile from md (HR-02, Q2). */}
            <span className="hidden items-center gap-1 md:flex">
              {messages && (
                <HoverHint label={t('hints.messages')} side="bottom">
                  {messages.top}
                </HoverHint>
              )}
              <HoverHint label={t('hints.notifications')} side="bottom">
                {bell}
              </HoverHint>
              {profileName && (
                // Your account's menu, as Reddit's (specs/profile-menu PM-01): against the edge.
                <HoverHint label={t('hints.profile')} side="bottom" align="end">
                  <ProfileMenu variant="icon" username={profileName} avatarUrl={profileAvatarUrl} />
                </HoverHint>
              )}
            </span>
          </AccountButtons>
          {/* Without a session only: with one, its settings are in the profile menu (PM-05).
              Against the window's right edge: the bubble lines up from there. */}
          <SignedOutOnly>
            <HoverHint label={t('hints.more')} side="bottom" align="end">
              <MoreMenu />
            </HoverHint>
          </SignedOutOnly>
        </div>
      </div>
    </header>
  )
}
