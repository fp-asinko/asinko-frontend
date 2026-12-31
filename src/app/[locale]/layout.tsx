import { EllipsisIcon, HouseIcon } from 'lucide-react'
import { Suspense } from 'react'
import type { Metadata, Viewport } from 'next'
import { Figtree } from 'next/font/google'
import { cookies, headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'
import { AppShell, type NavItem } from '@/components/organisms/app-shell'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { JoinedProvider } from '@/components/organisms/join'
import { env } from '@/env'
// Its own path, not the feature's index: the index also exports the community page, and every
// client component reachable from the layout would load on every page (JS budget, seo.md).
import { MentionPreviews } from '@/features/communities/components/mention-previews'
import { ComposeProvider } from '@/components/organisms/compose'
// By its path (JS budget).
import { NotificationsBell } from '@/features/notifications/components/notifications-bell'
// By its path, not the feature's index (seo.md: the layout loads every client component it reaches).
import { SearchLauncher } from '@/features/search/components/search-launcher'
import { UnreadCount } from '@/features/notifications/components/unread-count'
// By its path: the feature's index would bring the window along (seo.md).
import { MessagesLauncher } from '@/features/messages/components/messages-launcher'
import { InterestsSidebar, InterestsSkeleton } from '@/features/interests'
import { legalPublication } from '@/features/legal'
// By its path: the organisms' index would bring more to every route (seo.md).
import { LegalStrip } from '@/components/organisms/site-footer/legal-strip'
import { SiteFooter } from '@/components/organisms/site-footer/site-footer'
import { OG_LOCALES } from '@/i18n/alternates'
import { pickClientMessages } from '@/i18n/client-messages'
// By its path: the organisms' index would bring more to every route (seo.md).
import { TimeZoneSync } from '@/components/organisms/time-zone-sync'
import { routing } from '@/i18n/routing'
import { APP_VERSION } from '@/lib/app-version'
import { BETA_WELCOME_COOKIE } from '@/lib/beta-welcome'
import { BetaWelcome } from '@/components/organisms/beta-welcome/beta-welcome'
import { isIndexable } from '@/lib/seo/robots'
import { isDiscordBot, SHARE_THEME } from '@/lib/share-image/share-metadata'
import { LEFT_COLUMN_COOKIE, siteFolded } from '@/lib/left-column'
import { readRecovery } from '@/lib/auth/recovery-cookie'
import { readSession } from '@/lib/auth/session'
import { getAccountState, getViewer } from '@/lib/session'
// By their paths (JS budget): the modal's forms load when it shows them.
import { logOut } from '@/features/auth/actions/log-out.action'
import { saveLocale } from '@/features/auth/actions/save-locale.action'
import { AuthGateForms } from '@/features/auth/components/auth-gate-forms'
import { Providers } from './providers'
import '../globals.css'

// The prototype's typeface (specs/home/design.md §2). next/font downloads it at build time and
// serves it from this site: the browser never contacts Google (CSP font-src 'self').
const figtree = Figtree({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-figtree',
})

// Root layout: [locale] is the top segment so next/root-params can read it anywhere on the server.
// Defaults for every page (seo.md). Each page adds its canonical and hreflang (alternates).
export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations('metadata')
  const title = t('title')

  return {
    metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
    title: { default: title, template: `%s · ${title}` },
    description: t('description'),
    applicationName: title,
    openGraph: {
      siteName: title,
      type: 'website',
      locale: hasLocale(routing.locales, locale) ? OG_LOCALES[locale] : undefined,
    },
    // The share images are 1200×630 (specs/share-preview SP-05): the large card on X.
    twitter: { card: 'summary_large_image' },
    // Outside production nothing is indexable (F-31, security.md).
    robots: isIndexable(env.APP_ENV) ? undefined : { index: false, follow: false },
  }
}

// viewport-fit=cover exposes the iPhone safe areas (notch, home indicator) to env(). Discord's bot
// also gets the brand's color for its card's edge (specs/share-cards SC-07): only it, since a
// browser would tint its own bars with it.
export async function generateViewport(): Promise<Viewport> {
  const userAgent = (await headers()).get('user-agent')
  return { viewportFit: 'cover', ...(isDiscordBot(userAgent) ? { themeColor: SHARE_THEME } : {}) }
}

/** Both bells, each with the unread number streamed in (specs/notifications-center NC-02). */
function bellsOf(name: string, short: string) {
  const badge = (
    <Suspense fallback={null}>
      <UnreadCount />
    </Suspense>
  )
  return {
    top: <NotificationsBell variant="icon" name={name} badge={badge} />,
    bar: <NotificationsBell variant="bar" name={name} label={short} badge={badge} />,
  }
}

export default async function LocaleLayout({ children, right, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

  // Set by src/proxy.ts. Reading headers also keeps every page dynamic, which the nonce requires.
  const nonce = (await headers()).get('x-nonce') ?? undefined
  const t = await getTranslations('common.nav')
  // The browser gets only the namespaces its Client Components use (i18n.md).
  const clientMessages = pickClientMessages(await getMessages())
  // Who can act: without a session, actions open the account modal (specs/guest-experience).
  const viewer = await getViewer()
  const signedIn = viewer !== null
  // Signed in without a username: everything takes it to choose one (specs/auth AU-11).
  const needsProfile = (await getAccountState()) === 'needs-profile'
  const session = needsProfile ? await readSession() : null
  // The left column as the viewer left it: drawn so on the server, nothing jumps (specs/sidebar-toggle).
  const cookieStore = await cookies()
  const leftFolded = siteFolded(cookieStore.get(LEFT_COLUMN_COOKIE)?.value)
  // The beta's welcome, until this browser closes it once (specs/beta BT-06, BT-08).
  const welcomeSeen = cookieStore.has(BETA_WELCOME_COOKIE)
  // Its texts, only while it may still show: whoever saw it costs nothing more (BT-11).
  const tWelcome = welcomeSeen ? null : await getTranslations('betaWelcome')
  const tCommon = welcomeSeen ? null : await getTranslations('common')
  // Whether the legal pages are published: their links, or "Coming soon" (specs/launch-0104 LA-13).
  const legalPublished = legalPublication().published

  // Only views that exist (F-23b): each view's spec registers its own item.
  const navItems: NavItem[] = [{ href: '/', label: t('home'), icon: <HouseIcon /> }]

  return (
    // next-themes sets the theme class on <html> before hydration.
    <html lang={locale} className={figtree.variable} suppressHydrationWarning>
      <body>
        <NextIntlClientProvider messages={clientMessages}>
          {/* The viewer's zone for every date (specs/local-time). */}
          <TimeZoneSync />
          <Providers nonce={nonce}>
            {/* Joined communities of this visit: every join button hides at once (specs/community-first).
                Around the account modal too: the onboarding joins and follows in it (specs/onboarding OB3-11). */}
            <JoinedProvider>
              <AuthGateProvider
                signedIn={signedIn}
                needsProfile={needsProfile}
                viewerAvatar={
                  viewer && (
                    <UserAvatar name={viewer.username} imageUrl={viewer.avatarUrl} size="xs" />
                  )
                }
                viewerName={viewer?.username ?? null}
                // Log in and sign up inside the modal, and log out (specs/auth AU-01, AU-14).
                forms={
                  <AuthGateForms
                    suggestion={session?.suggestion ?? null}
                    suggestedName={session?.nameSuggestion ?? null}
                    // The email's link, for "Choose a new password" (password-recovery § 12).
                    hasRecoveryLink={(await readRecovery()) !== null}
                  />
                }
                logOut={logOut}
                legalPublished={legalPublished}
                // The account's emails in the site's language (specs/launch-0104 LA-56).
                saveLocale={saveLocale}
              >
                {/* The page's community for every "Create" (specs/submit-page SU-02). */}
                <ComposeProvider>
                  <AppShell
                    navItems={navItems}
                    sidebar={
                      // Streamed: the shell and the page never wait for the column's data
                      // (specs/feed-navigation FN-08), as a language switch re-renders the layout.
                      <Suspense fallback={<InterestsSkeleton />}>
                        <div className="arrive">
                          <InterestsSidebar legalPublished={legalPublished} />
                        </div>
                      </Suspense>
                    }
                    // Each page's right column (the @right slot): the widgets, or its own (specs/submit-page).
                    right={right}
                    // The legal links, copyright and version, at its end (specs/sidebar-resources RS-13).
                    rightFooter={<SiteFooter published={legalPublished} />}
                    // Their photo in place of the icon, when they have one (HR-02).
                    profileName={viewer?.username ?? null}
                    profileAvatarUrl={viewer?.avatarUrl ?? null}
                    // The shell and the page never wait for it (specs/notifications-center NC-03).
                    bells={
                      viewer ? bellsOf(t('notifications'), t('notificationsShort')) : undefined
                    }
                    // Direct messages, with a session (specs/direct-messages DM-01): the window is
                    // the top one's, in a portal.
                    version={APP_VERSION}
                    messages={
                      viewer
                        ? { top: <MessagesLauncher hostsWindow />, mobile: <MessagesLauncher /> }
                        : undefined
                    }
                    // The search of each bar, its panel deferred to first use (specs/search SR-28).
                    search={{
                      bar: <SearchLauncher variant="bar" />,
                      icon: <SearchLauncher variant="icon" />,
                      nav: <SearchLauncher variant="nav" />,
                    }}
                    leftFolded={leftFolded}
                    // "Not financial advice" and the legal pages, at the end of every page (LA-15).
                    footer={<LegalStrip published={legalPublished} />}
                  >
                    {children}
                  </AppShell>
                  {/* Hover cards of groups, people and assets (specs/mention-preview). */}
                  <MentionPreviews />
                  {tWelcome && tCommon && (
                    <BetaWelcome
                      texts={{
                        title: tWelcome('title'),
                        badge: tCommon('beta', { version: APP_VERSION }),
                        whatTitle: tWelcome('whatTitle'),
                        what: tWelcome('what'),
                        betaTitle: tWelcome('betaTitle'),
                        beta: tWelcome('beta'),
                        reportTitle: tWelcome('reportTitle'),
                        // Signed out, the "⋯" of the top bar; signed in, your photo's menu (BT-07).
                        report: signedIn
                          ? tWelcome('reportSignedIn')
                          : tWelcome.rich('reportSignedOut', {
                              menu: () => (
                                <span className="inline-flex translate-y-0.5 items-center">
                                  <EllipsisIcon aria-hidden className="size-4" />
                                  <span className="sr-only">{tCommon('menu.more')}</span>
                                </span>
                              ),
                            }),
                        ok: tWelcome('ok'),
                        reportBug: tCommon('bugReport.label'),
                        close: tWelcome('close'),
                      }}
                    />
                  )}
                </ComposeProvider>
              </AuthGateProvider>
            </JoinedProvider>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
