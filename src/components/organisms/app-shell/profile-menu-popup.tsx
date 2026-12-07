'use client'

import { LanguagesIcon, LogOutIcon, MoonIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { useTransition, type RefObject } from 'react'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { useAuthGate } from '@/components/organisms/auth-gate'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { Link } from '@/i18n/navigation'
import { routing, type Locale } from '@/i18n/routing'
import { profileLinks } from './profile-menu-items'
import { useSwitchLocale } from './use-switch-locale'

const ITEM = 'min-h-10 gap-3 px-2.5 type-ui [&_svg]:size-4.5 [&_svg]:text-muted-foreground'

/**
 * Your account's menu (specs/profile-menu PM-02, PM-03), loaded on the first open: your profile on
 * top, as Reddit's; then what is yours, language and dark mode, Settings and Log out. `menu` is the
 * dropdown from md; `panel`, the phone's, comes with the bottom bar (task 3).
 */
export function ProfileMenuPopup({
  mode,
  open,
  onOpenChange,
  anchor,
  username,
  avatarUrl,
}: {
  mode: 'menu' | 'panel'
  open: boolean
  onOpenChange: (open: boolean) => void
  anchor: RefObject<HTMLButtonElement | null>
  username: string
  avatarUrl: string | null
}) {
  const t = useTranslations('profileMenu')
  const tCommon = useTranslations('common')
  const tAuth = useTranslations('authGate.menu')
  const locale = useLocale() as Locale
  const { resolvedTheme, setTheme } = useTheme()
  const { logOut } = useAuthGate()
  const switchLocale = useSwitchLocale()
  const [, startTransition] = useTransition()
  const { profile, links } = profileLinks(locale, username)
  const handle = `@${username}`

  if (mode === 'panel') return null

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuContent anchor={anchor} finalFocus={anchor} align="end" className="w-65 p-1.5">
        <DropdownMenuGroup>
          {/* One link with its parts spaced, its name from what it says (design-system.md). */}
          <DropdownMenuItem render={<Link href={profile} />} className="min-h-14 gap-3 px-2.5">
            <UserAvatar name={handle} colorKey={username} imageUrl={avatarUrl} size="md" />
            <span className="flex min-w-0 flex-col">
              <span className="type-ui font-semibold">{t('viewProfile')}</span>{' '}
              <span className="truncate type-meta text-muted-foreground">{handle}</span>
            </span>
          </DropdownMenuItem>
          {links
            .filter((link) => link.key !== 'settings')
            .map(({ key, href, icon: Icon }) => (
              <DropdownMenuItem key={key} render={<Link href={href} />} className={ITEM}>
                <Icon aria-hidden />
                {t(key)}
              </DropdownMenuItem>
            ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-3 px-2.5 type-meta">
            <LanguagesIcon aria-hidden className="size-4.5" />
            {tCommon('locale.label')}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={locale}
            onValueChange={(value) => switchLocale(value as Locale)}
          >
            {routing.locales.map((each) => (
              // lang: each name is read in its own language (WCAG 3.1.2).
              <DropdownMenuRadioItem key={each} value={each} lang={each} className="min-h-10 pl-10">
                {tCommon(`locale.names.${each}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuCheckboxItem
          className={ITEM}
          checked={resolvedTheme === 'dark'}
          onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
        >
          <MoonIcon aria-hidden />
          {tCommon('theme.toggle')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {links
            .filter((link) => link.key === 'settings')
            .map(({ key, href, icon: Icon }) => (
              <DropdownMenuItem key={key} render={<Link href={href} />} className={ITEM}>
                <Icon aria-hidden />
                {t(key)}
              </DropdownMenuItem>
            ))}
          <DropdownMenuItem
            className={ITEM}
            onClick={() =>
              startTransition(async () => {
                await logOut()
              })
            }
          >
            <LogOutIcon aria-hidden />
            {tAuth('logOut')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
