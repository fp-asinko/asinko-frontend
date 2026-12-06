import { BellIcon, CirclePlusIcon, SearchIcon, UserIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { ComingSoon } from '@/components/molecules/coming-soon'
import { NavLink } from '@/components/molecules/nav-link'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { GatedComingSoon, SignedInOnly } from '@/components/organisms/auth-gate'
import { ComposeTrigger } from '@/components/organisms/compose'
import { cn } from '@/lib/utils'
import type { NavItem } from './nav-item.types'

const CREATE_ITEM =
  'flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg px-2 type-meta text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

const SOON_ITEM =
  'flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg px-2 type-meta text-muted-foreground'

/*
 * Mobile only (< md), five items as in the prototype (Home · Search · Create · Notif · Profile).
 * Only the registered destinations work; the rest are shown disabled (H-26). Create opens the
 * post editor (specs/post-create-detail PC-02). Notif opens the notifications' panel
 * (specs/notifications-center NC-01). Profile takes you to your own page, or without a
 * session opens the log-in modal (specs/header-refresh HR-02).
 */
export function BottomNav({
  items,
  profileHref = null,
  profileAvatarUrl = null,
  bell,
}: {
  items: NavItem[]
  profileHref?: string | null
  /** The viewer's photo, in place of the profile icon when they have one (HR-02). */
  profileAvatarUrl?: string | null
  /** The notifications' bell, which opens their panel. */
  bell?: ReactNode
}) {
  const t = useTranslations('common.nav')
  const soon = (label: string, icon: ReactNode) => (
    <li>
      {/* At the bottom of the screen the bubble opens upwards. */}
      <ComingSoon label={label} className={SOON_ITEM} placement="above">
        <span aria-hidden className="[&_svg]:size-6">
          {icon}
        </span>
        <span aria-hidden>{label}</span>
      </ComingSoon>
    </li>
  )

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
        {soon(t('search'), <SearchIcon />)}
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
          {profileHref ? (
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
          {profileHref ? (
            <NavLink
              href={profileHref}
              label={t('profile')}
              icon={
                profileAvatarUrl ? (
                  <UserAvatar name="" imageUrl={profileAvatarUrl} className="size-6" />
                ) : (
                  <UserIcon />
                )
              }
              variant="bar"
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
