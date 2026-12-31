'use client'

import { UserIcon } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import { navLinkVariants } from '@/components/molecules/nav-link'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { cn } from '@/lib/utils'

// The menu (a Base UI Menu, or the phone's panel) comes on the first open, and is fetched ahead
// when the pointer or the focus reaches the button, as the "⋯" (seo.md, specs/profile-menu § 2).
const loadPopup = () => import('./profile-menu-popup')
const ProfileMenuPopup = dynamic(() => loadPopup().then((module) => module.ProfileMenuPopup), {
  ssr: false,
})

/**
 * Your photo in the bars (specs/profile-menu PM-01, PM-06): opens your account's menu, as Reddit's.
 * `icon` is the top bar's, a dropdown from md; `bar` the bottom bar's "Profile", a panel from the
 * right.
 */
export function ProfileMenu({
  variant,
  username,
  avatarUrl,
  version,
}: {
  variant: 'icon' | 'bar'
  username: string
  avatarUrl: string | null
  /** For Report a bug (specs/beta BT-12). */
  version: string
}) {
  const t = useTranslations('profileMenu')
  const tNav = useTranslations('common.nav')
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [requested, setRequested] = useState(false)
  // The trigger is outside the menu: pressing it while open closes it (outside press), so the
  // click that follows must not open it again (as the "⋯").
  const wasOpen = useRef(false)

  const picture = avatarUrl ? (
    <UserAvatar name="" imageUrl={avatarUrl} className={variant === 'bar' ? 'size-6' : undefined} />
  ) : (
    <UserIcon />
  )

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup={variant === 'icon' ? 'menu' : 'dialog'}
        aria-expanded={open}
        aria-label={variant === 'icon' ? t('label') : undefined}
        onPointerEnter={loadPopup}
        onFocus={loadPopup}
        onPointerDown={() => (wasOpen.current = open)}
        onClick={() => {
          setRequested(true)
          setOpen(!wasOpen.current)
          wasOpen.current = false
        }}
        className={cn(navLinkVariants({ variant, active: open }))}
      >
        {/* A flex box, not inline: inline, the photo sat on the text's baseline, lower than the
            bell and "Create" beside it. */}
        <span aria-hidden className={cn('flex', variant === 'bar' && '[&_svg]:size-6')}>
          {picture}
        </span>
        {variant === 'bar' && (
          <>
            <span aria-hidden>{tNav('profile')}</span>
            <span className="sr-only">{t('label')}</span>
          </>
        )}
      </button>
      {requested && (
        <ProfileMenuPopup
          mode={variant === 'icon' ? 'menu' : 'panel'}
          open={open}
          onOpenChange={setOpen}
          anchor={trigger}
          username={username}
          avatarUrl={avatarUrl}
          version={version}
        />
      )}
    </>
  )
}
