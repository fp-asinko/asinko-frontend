import type { Metadata } from 'next'
import { getFormatter, getTranslations } from 'next-intl/server'
import { env } from '@/env'
import { buildAlternates, OG_LOCALES } from '@/i18n/alternates'
import { safeLocale } from '@/i18n/safe-locale'
import { brandImagePath, pageImagePath, shareImage } from '@/lib/share-image/share-metadata'
import { communityPath, type CommunityKind } from '@/lib/communities/paths'
import { notFound } from 'next/navigation'
import { getOrThrow } from '@/lib/api'
import { getCommunityPage } from '../lib/community-api'
import { getAssetSummary } from '../lib/asset-api'
import { resolveAssetPage, resolveCommunityPage } from '../lib/community-route'
import { getProfileDetails } from '../lib/profile-api'
import {
  assetShareMarket,
  communityShareDescription,
  membersStat,
  profileShareDescription,
} from '../lib/share-card-data'
import { shareMessages } from '../lib/share-messages'

/**
 * Title, description, canonical and hreflang of a community page (CP-03). A community that does
 * not resolve gets no metadata of its own: the page shows the not-found page or redirects.
 */
export async function communityMetadata(
  kind: CommunityKind,
  slug: string,
  rawLocale: string,
): Promise<Metadata> {
  const locale = safeLocale(rawLocale)
  // An asset's community by its linkedCommunity, never by its symbol (specs/backend-answer-1020).
  const assetCommunity = kind === 'asset' ? await assetCommunitySlug(slug) : slug
  if (assetCommunity === null) return assetMetadata(slug, locale)
  const result = await getCommunityPage(assetCommunity)
  if (!result.ok && kind === 'asset') return assetMetadata(slug, locale)
  if (!result.ok || result.data.kind !== kind) return {}
  const page = result.data
  const [t, site, format, m] = await Promise.all([
    getTranslations({ locale, namespace: 'communities.meta' }),
    getTranslations({ locale, namespace: 'metadata' }),
    getFormatter({ locale }),
    shareMessages(locale),
  ])
  // A profile is titled with its display name when there is one.
  const profile = kind === 'user' ? await getProfileDetails(page.slug) : null
  const shownProfile = profile?.ok && profile.data.isPublic ? profile.data : null
  const title = (profile?.ok && profile.data.displayName) || page.handle
  // What its card says (specs/share-cards SC-02): a profile's track record, a group's members, an
  // asset's price too.
  const market =
    kind === 'asset' ? await getAssetSummary(slug).then((r) => (r.ok ? r.data.market : null)) : null
  const description =
    (shownProfile && profileShareDescription(shownProfile, format, m)) ||
    (kind !== 'user'
      ? communityShareDescription(
          page.description,
          membersStat(page, format, m),
          assetShareMarket(market, format),
        )
      : null) ||
    (profile?.ok && profile.data.bio) ||
    page.description ||
    t('description', { handle: page.handle })
  // The page's openGraph replaces the layout's: the site's name and its image go again (specs/
  // share-preview SP-04). Its own card (SC-14, SC-17, SC-18); a private profile, the brand's (SC-16).
  const image =
    kind === 'user' && !shownProfile
      ? shareImage(brandImagePath(locale), site('description'))
      : shareImage(
          pageImagePath(locale, page.path),
          shownProfile
            ? [shownProfile.displayName, `@${shownProfile.username}`].filter(Boolean).join(' · ')
            : [page.handle, page.subtitle].filter(Boolean).join(' · '),
        )
  return {
    title,
    description,
    alternates: buildAlternates(env.NEXT_PUBLIC_SITE_URL, locale, page.path),
    openGraph: {
      title,
      description,
      siteName: site('title'),
      locale: OG_LOCALES[locale],
      ...image.openGraph,
    },
    twitter: image.twitter,
  }
}

/** The slug of an asset's community, or null without one (or not in the catalog). */
async function assetCommunitySlug(symbol: string): Promise<string | null> {
  const asset = await getAssetSummary(symbol)
  return asset.ok ? asset.data.communitySlug : null
}

/** An asset without a community (BA-09): its symbol and name, and the brand's share image. */
async function assetMetadata(
  symbol: string,
  locale: ReturnType<typeof safeLocale>,
): Promise<Metadata> {
  const result = await getAssetSummary(symbol)
  if (!result.ok) return {}
  const asset = result.data
  const [site, format] = await Promise.all([
    getTranslations({ locale, namespace: 'metadata' }),
    getFormatter({ locale }),
  ])
  const path = communityPath('asset', asset.symbol)
  const image = shareImage(pageImagePath(locale, path), `${asset.handle} · ${asset.name}`)
  const description =
    communityShareDescription(asset.name, null, assetShareMarket(asset.market, format)) ??
    asset.name
  return {
    title: asset.handle,
    description,
    alternates: buildAlternates(env.NEXT_PUBLIC_SITE_URL, locale, path),
    openGraph: {
      title: asset.handle,
      description,
      siteName: site('title'),
      locale: OG_LOCALES[locale],
      ...image.openGraph,
    },
    twitter: image.twitter,
  }
}

/**
 * An /asset route (BA-09): its community with the page's own path, or the asset alone while it has
 * none; a 404 or a redirect as any community (CP-02).
 */
export async function resolveAssetRoute(symbol: string, locale: string) {
  const resolved = await resolveAssetPage(symbol, safeLocale(locale))
  return resolved.kind === 'community'
    ? // Its page by its symbol, as the page says it: never by its community's slug (brk-b).
      { ...resolved, path: resolved.page.path }
    : resolved
}

/** The community of a route, or its 404 or redirect (CP-02), with the page's own path. */
export async function resolveCommunityRoute(kind: CommunityKind, slug: string, locale: string) {
  const page = await resolveCommunityPage(slug, kind, safeLocale(locale))
  return { page, path: page.path }
}

/**
 * A /user page: the personal channel (404 or redirect as any community) and the profile, in
 * parallel (specs/community-pages § 12). A profile that does not exist is the not-found page.
 */
export async function resolveProfileRoute(username: string, locale: string) {
  const [route, profile] = await Promise.all([
    resolveCommunityRoute('user', username, locale),
    getProfileDetails(username),
  ])
  if (!profile.ok && (profile.code === 'NOT_FOUND' || profile.code === 'INVALID')) notFound()
  return { ...route, profile: getOrThrow(profile) }
}
