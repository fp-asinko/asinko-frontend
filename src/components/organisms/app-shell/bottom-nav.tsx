import { BellIcon, CirclePlusIcon, UserIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { NavLink } from '@/components/molecules/nav-link'
import { GatedComingSoon, SignedInOnly } from '@/components/organisms/auth-gate'
import { ComposeTrigger } from '@/components/organisms/compose'
import { cn } from '@/lib/utils'
import type { NavItem } from './nav-item.types'
import { ProfileMenu } from './profile-menu'

const CREATE_ITEM =
  'flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg px-2 type-meta text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

/*
 * Mobile only (< md), five items as in the prototype (Home · Search · Create · Notif · Profile).
 * Only the registered destinations work; the rest are shown disabled (H-26). Create opens the
 * post editor (specs/post-create-detail PC-02). Notif opens the notifications' panel
 * (specs/notifications-center NC-01). Profile takes you to your own page, or without a
 * session opens the log-in modal (specs/header-refresh HR-02).
 */
export function BottomNav({
  items,
  profileName = null,
  profileAvatarUrl = null,
  bell,
  search,
  version = '',
}: {
  items: NavItem[]
  /** The viewer's username: Profile opens the account menu (specs/profile-menu PM-06). */
  profileName?: string | null
  /** The viewer's photo, in place of the profile icon when they have one (HR-02). */
  profileAvatarUrl?: string | null
  /** The notifications' bell, which opens their panel. */
  bell?: ReactNode
  /** The search, which opens the full screen (specs/search SR-05). */
  search?: ReactNode
  /** For Report a bug in the profile panel (specs/beta BT-12). */
  version?: string
}) {
  const t = useTranslations('common.nav')
  return (
    <nav
      aria-label={t('main')}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-header/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden reduced-transparency:bg-header reduced-transparency:backdrop-blur-none"
    >
      <ul className="flex items-center justify-around px-1 py-1">
        {items.map((item) => (
          <li key={item.href}>
            <NavLink {...item} variant="bar" />
          </li>
        ))}
        {search && <li>{search}</li>}
        {/* Only with a session, as the top bar's (PO, 2026-10-21). */}
        <SignedInOnly>
          <li>
            <ComposeTrigger className={cn(CREATE_ITEM, 'tap')}>
              <CirclePlusIcon aria-hidden className="size-6" />
              {t('create')}
            </ComposeTrigger>
          </li>
        </SignedInOnly>
        <li>
          {profileName ? (
            bell
          ) : (
            <GatedComingSoon
              action="login"
              label={t('notificationsShort')}
              className={cn(CREATE_ITEM, 'tap')}
            >
              <BellIcon aria-hidden className="size-6" />
              <span aria-hidden>{t('notificationsShort')}</span>
            </GatedComingSoon>
          )}
        </li>
        <li>
          {profileName ? (
            // Your account's menu, a panel from the right as Reddit's (specs/profile-menu PM-06).
            <ProfileMenu
              variant="bar"
              username={profileName}
              avatarUrl={profileAvatarUrl}
              version={version}
            />
          ) : (
            <GatedComingSoon action="login" label={t('profile')} className={cn(CREATE_ITEM, 'tap')}>
              <UserIcon aria-hidden className="size-6" />
              <span aria-hidden>{t('profile')}</span>
            </GatedComingSoon>
          )}
        </li>
      </ul>
    </nav>
  )
}
