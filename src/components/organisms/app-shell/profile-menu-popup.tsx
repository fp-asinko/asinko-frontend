'use client'

import {
  BugIcon,
  FileTextIcon,
  LanguagesIcon,
  LogOutIcon,
  MoonIcon,
  PencilIcon,
  SettingsIcon,
  TrophyIcon,
  type LucideIcon,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useTransition,
  type MouseEvent,
  type RefObject,
} from 'react'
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { routing, type Locale } from '@/i18n/routing'
import { settingsPath } from '@/i18n/settings-path'
import { submitPath } from '@/i18n/submit-path'
import { useBugReportHref } from './use-bug-report-href'

// One module for the dropdown, the phone's panel and their links: each small module shared
// between deferred chunks adds an entry to the loader list every route loads (seo.md).

/**
 * The same page in another language, keeping its filters (H-27), and the account's emails in it
 * too, without waiting (specs/launch-0104 LA-56).
 */
function useSwitchLocale() {
  const pathname = usePathname()
  const router = useRouter()
  const { saveLocale } = useAuthGate()
  const [, startTransition] = useTransition()
  return (next: Locale) => {
    void saveLocale(next)
    startTransition(() => router.replace(`${pathname}${window.location.search}`, { locale: next }))
  }
}

type ProfileLink = {
  key: 'editProfile' | 'drafts' | 'achievements' | 'settings'
  href: string
  icon: LucideIcon
}

/**
 * The menu's links (specs/profile-menu PM-03), the same for the dropdown and the phone's panel.
 * Edit profile and Drafts open their window on arrival (§ 4). Paths without the locale: the
 * localized Link adds it.
 */
function profileLinks(locale: Locale, username: string): { profile: string; links: ProfileLink[] } {
  const profile = `/user/${encodeURIComponent(username)}`
  return {
    profile,
    links: [
      { key: 'editProfile', href: `${profile}?edit=1`, icon: PencilIcon },
      { key: 'drafts', href: `${submitPath(locale)}?drafts=1`, icon: FileTextIcon },
      { key: 'achievements', href: `${profile}/achievements`, icon: TrophyIcon },
      { key: 'settings', href: settingsPath(locale), icon: SettingsIcon },
    ],
  }
}

const ITEM = 'min-h-10 gap-3 px-2.5 type-ui [&_svg]:size-4.5 [&_svg]:text-muted-foreground'

/**
 * Your account's menu (specs/profile-menu PM-02, PM-03), loaded on the first open: your profile on
 * top, as Reddit's; then what is yours, language and dark mode, Settings and Log out. `menu` is the
 * dropdown from md; `panel`, the phone's from the bottom bar, in the same deferred module (§ 2).
 */
export function ProfileMenuPopup({
  mode,
  open,
  onOpenChange,
  anchor,
  username,
  avatarUrl,
  version,
}: {
  mode: 'menu' | 'panel'
  open: boolean
  onOpenChange: (open: boolean) => void
  anchor: RefObject<HTMLButtonElement | null>
  username: string
  avatarUrl: string | null
  version: string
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
  const bugReport = useBugReportHref(version)

  if (mode === 'panel') {
    return (
      <ProfilePanel
        open={open}
        onOpenChange={onOpenChange}
        anchor={anchor}
        username={username}
        avatarUrl={avatarUrl}
        version={version}
      />
    )
  }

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
          {/* Opens the person's email app: nothing is sent from here (specs/beta BT-13). */}
          <DropdownMenuItem
            // eslint-disable-next-line jsx-a11y/anchor-has-content -- Base UI passes the item's children in props
            render={(props) => <a {...props} href={bugReport} />}
            className={ITEM}
          >
            <BugIcon aria-hidden />
            {tCommon('bugReport.label')}
          </DropdownMenuItem>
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

const ROW =
  'flex min-h-12 w-full items-center gap-3 rounded-lg px-3 type-ui outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground'

/**
 * Your account's menu on a phone (specs/profile-menu PM-06), as Reddit's: a panel from the right,
 * the whole height, with the same options as the dropdown. It takes a history entry of its own, so
 * the system's Back closes it (as the search's full screen, specs/search § 6).
 */
function ProfilePanel({
  open,
  onOpenChange,
  anchor,
  username,
  avatarUrl,
  version,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  anchor: RefObject<HTMLButtonElement | null>
  username: string
  avatarUrl: string | null
  version: string
}) {
  const t = useTranslations('profileMenu')
  const tCommon = useTranslations('common')
  const tAuth = useTranslations('authGate.menu')
  const locale = useLocale() as Locale
  const { resolvedTheme, setTheme } = useTheme()
  const { logOut } = useAuthGate()
  const router = useRouter()
  const switchLocale = useSwitchLocale()
  const [, startTransition] = useTransition()
  const languageId = useId()
  const bugReport = useBugReportHref(version)
  const { profile, links } = profileLinks(locale, username)
  const handle = `@${username}`
  // Whether our history entry is the current one: Back (or the X) takes it out.
  const pushed = useRef(false)

  const closed = useEffectEvent(() => {
    pushed.current = false
    onOpenChange(false)
  })

  useEffect(() => {
    if (!open) return
    if (!pushed.current) {
      window.history.pushState(null, '', window.location.href)
      pushed.current = true
    }
    const onPop = () => closed()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [open])

  /** The X, Esc, a tap outside: back over our entry, which closes it. */
  const close = () => {
    if (pushed.current) window.history.back()
    else onOpenChange(false)
  }
  /** A link replaces our entry: Back from the new page goes to where the panel opened. */
  /**
   * A link replaces our entry with its page: Back from there goes to where the panel opened. A
   * history.back() here would race the link's navigation and undo it.
   */
  const go = (event: MouseEvent, href: string) => {
    event.preventDefault()
    const replace = pushed.current
    pushed.current = false
    onOpenChange(false)
    if (replace) router.replace(href)
    else router.push(href)
  }
  /** Log out: our entry goes first, then the session. */
  const leave = () => {
    if (pushed.current) {
      pushed.current = false
      window.history.back()
    }
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={(next) => !next && close()}>
      <SheetContent
        side="right"
        closeLabel={t('close')}
        finalFocus={anchor}
        className="w-[min(20rem,85vw)] gap-0 overflow-y-auto p-2 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
      >
        <SheetTitle className="sr-only">{t('label')}</SheetTitle>
        <nav aria-label={t('label')} className="flex flex-col gap-0.5 pt-10">
          <Link
            href={profile}
            onClick={(event) => go(event, profile)}
            className={`${ROW} min-h-16`}
          >
            <UserAvatar name={handle} colorKey={username} imageUrl={avatarUrl} size="lg" />
            <span className="flex min-w-0 flex-col">
              <span className="font-semibold">{t('viewProfile')}</span>{' '}
              <span className="truncate type-meta text-muted-foreground">{handle}</span>
            </span>
          </Link>
          {links
            .filter((link) => link.key !== 'settings')
            .map(({ key, href, icon: Icon }) => (
              <Link key={key} href={href} onClick={(event) => go(event, href)} className={ROW}>
                <Icon aria-hidden />
                {t(key)}
              </Link>
            ))}
        </nav>
        <hr className="my-2 border-border" />
        <div className="flex flex-col gap-1 px-3 py-1">
          <p
            id={languageId}
            className="flex items-center gap-3 type-meta text-muted-foreground [&_svg]:size-5"
          >
            <LanguagesIcon aria-hidden />
            {tCommon('locale.label')}
          </p>
          <RadioGroup
            aria-labelledby={languageId}
            value={locale}
            onValueChange={(value) => switchLocale(value as Locale)}
            className="gap-0 pl-8"
          >
            {routing.locales.map((each) => (
              <label
                key={each}
                lang={each}
                className="flex min-h-11 cursor-pointer items-center gap-3 type-ui"
              >
                <RadioGroupItem value={each} />
                {tCommon(`locale.names.${each}`)}
              </label>
            ))}
          </RadioGroup>
        </div>
        <label className={`${ROW} cursor-pointer justify-between hover:bg-transparent`}>
          <span className="flex items-center gap-3">
            <MoonIcon aria-hidden />
            {tCommon('theme.toggle')}
          </span>
          <Switch
            checked={resolvedTheme === 'dark'}
            onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
          />
        </label>
        <hr className="my-2 border-border" />
        {links
          .filter((link) => link.key === 'settings')
          .map(({ key, href, icon: Icon }) => (
            <Link key={key} href={href} onClick={(event) => go(event, href)} className={ROW}>
              <Icon aria-hidden />
              {t(key)}
            </Link>
          ))}
        <a href={bugReport} className={ROW}>
          <BugIcon aria-hidden />
          {tCommon('bugReport.label')}
        </a>
        <button
          type="button"
          className={ROW}
          onClick={() =>
            startTransition(async () => {
              leave()
              await logOut()
            })
          }
        >
          <LogOutIcon aria-hidden />
          {tAuth('logOut')}
        </button>
      </SheetContent>
    </Sheet>
  )
}
