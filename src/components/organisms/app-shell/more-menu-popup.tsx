'use client'

import { BugIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { useTransition, type RefObject } from 'react'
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
import { usePathname, useRouter } from '@/i18n/navigation'
import { routing, type Locale } from '@/i18n/routing'
import { useBugReportHref } from './use-bug-report-href'

/**
 * The "⋯" menu itself (Base UI Menu), loaded on the first open by MoreMenu (HR-03, HR-07):
 * language, dark mode, Report a bug (specs/beta BT-12) and, on phones without a session, Sign up;
 * with one, Log out (specs/auth AU-14).
 */
export function MoreMenuPopup({
  open,
  onOpenChange,
  anchor,
  compact,
  version,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  anchor: RefObject<HTMLButtonElement | null>
  /** Below md, where Sign up does not fit in the bar (HR-04). */
  compact: boolean
  /** For the bug report's subject and details (specs/beta BT-12). */
  version: string
}) {
  const t = useTranslations('common')
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const { signedIn, needsProfile, openGate, logOut, saveLocale } = useAuthGate()
  const [, startTransition] = useTransition()
  const tAuth = useTranslations('authGate.menu')
  const bugReport = useBugReportHref(version)

  function switchLocale(next: Locale) {
    // The account's emails in it too, without waiting (specs/launch-0104 LA-56).
    if (signedIn) void saveLocale(next)
    // Same page in the other language, keeping the filters (H-27).
    startTransition(() => router.replace(`${pathname}${window.location.search}`, { locale: next }))
  }

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuContent anchor={anchor} finalFocus={anchor} align="end" className="w-56">
        {!signedIn && compact && (
          // Sign up does not fit in the bar on phones (HR-04).
          <DropdownMenuGroup>
            <DropdownMenuItem className="min-h-10" onClick={() => openGate('signup')}>
              {t('menu.signup')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </DropdownMenuGroup>
        )}
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('locale.label')}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={locale}
            onValueChange={(value) => switchLocale(value as Locale)}
          >
            {routing.locales.map((each) => (
              // lang: each name is read in its own language (WCAG 3.1.2).
              <DropdownMenuRadioItem key={each} value={each} lang={each} className="min-h-10">
                {t(`locale.names.${each}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          className="min-h-10"
          checked={resolvedTheme === 'dark'}
          onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
        >
          {t('theme.toggle')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        {/* Opens the person's email app: nothing is sent from here (BT-13). */}
        <DropdownMenuItem
          // eslint-disable-next-line jsx-a11y/anchor-has-content -- Base UI passes the item's children in props
          render={(props) => <a {...props} href={bugReport} />}
          className="min-h-10 gap-2"
        >
          <BugIcon aria-hidden />
          {t('bugReport.label')}
        </DropdownMenuItem>
        {(signedIn || needsProfile) && (
          <DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="min-h-10"
              onClick={() =>
                startTransition(async () => {
                  await logOut()
                })
              }
            >
              {tAuth('logOut')}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
