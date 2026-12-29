import type { CSSProperties, ReactNode } from 'react'
import { LOGO_VIEWBOX } from '@/components/ui/asinko-logo'
import { identityIndex } from '@/lib/identity-color'
import { SHARE_COLORS as C, SHARE_IDENTITY } from '@/lib/share-image/colors'

// The pieces every share card is built with (specs/share-cards § 2). ImageResponse reads only inline
// styles and needs `display: flex` on every box with more than one child; its fonts are Figtree 400
// and 700. No data and no network here: each card gets its text already translated and cut, and
// its images as data: URIs (or null).

/** The card: the light theme, Figtree and the dark line at the bottom (specs/share-preview SP-03). */
export function ShareFrame({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: C.background,
        color: C.foreground,
        fontFamily: 'Figtree',
        borderBottom: `12px solid ${C.foreground}`,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

/** The Asinko wordmark at a height. */
export function ShareLogo({ src, height = 40 }: { src: string; height?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse draws <img>, not next/image
    <img
      src={src}
      alt=""
      width={Math.round((height * LOGO_VIEWBOX.width) / LOGO_VIEWBOX.height)}
      height={height}
    />
  )
}

/** Two letters of a handle, without its symbol: what an avatar without a picture shows. */
export function initials(handle: string): string {
  return handle
    .replace(/^[@#$]/, '')
    .slice(0, 2)
    .toUpperCase()
}

/** The identity hue's gradient of a stable key (design-system.md § Color de las tarjetas). */
export function identityGradient(colorKey: string): string {
  const [from, to] = SHARE_IDENTITY[identityIndex(colorKey)]!
  return `linear-gradient(135deg, ${from}, ${to})`
}

/**
 * An avatar: its picture, or the initials on the identity hue. Round for a person, a rounded
 * square for a community.
 */
export function ShareAvatar({
  handle,
  colorKey,
  src,
  size,
  round,
  ring = 0,
}: {
  handle: string
  colorKey: string
  src: string | null
  size: number
  round: boolean
  /** A white border, for an avatar that sits on a banner. */
  ring?: number
}) {
  const radius = round ? size / 2 : Math.round(size * 0.22)
  const box: CSSProperties = {
    width: size,
    height: size,
    borderRadius: radius,
    // A key set to undefined breaks ImageResponse (it reads every style as text): spread it.
    ...(ring ? { border: `${ring}px solid ${C.background}` } : {}),
    flexShrink: 0,
  }
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse draws <img>, not next/image
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      style={{ ...box, objectFit: 'cover', background: C.surface }}
    />
  ) : (
    <div
      style={{
        ...box,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundImage: identityGradient(colorKey),
        color: C.avatarForeground,
        fontSize: Math.round(size * 0.4),
        fontWeight: 700,
      }}
    >
      {initials(handle)}
    </div>
  )
}

/** A banner across the card: its picture, or the identity gradient (as IdentityBanner). */
export function ShareBanner({
  src,
  colorKey,
  height,
}: {
  src: string | null
  colorKey: string
  height: number
}) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse draws <img>, not next/image
    <img
      src={src}
      alt=""
      width={1200}
      height={height}
      style={{ width: '100%', height, objectFit: 'cover' }}
    />
  ) : (
    <div
      style={{
        display: 'flex',
        width: '100%',
        height,
        backgroundImage: identityGradient(colorKey),
      }}
    />
  )
}

/** A number and what it counts, as a profile's or a group's. */
export function ShareStat({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{ display: 'flex', fontSize: 48, fontWeight: 700, letterSpacing: -1 }}>
        {value}
      </div>
      <div style={{ display: 'flex', fontSize: 24, color: C.mutedForeground }}>{label}</div>
    </div>
  )
}

/** "@maria · 1,284 votes · 6 comments": the line at the bottom of a post's card. */
export function ShareByline({ parts }: { parts: (string | null)[] }) {
  const shown = parts.filter((part): part is string => !!part)
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        fontSize: 28,
        color: C.mutedForeground,
      }}
    >
      {shown.map((part, i) => (
        <div key={i} style={{ display: 'flex', gap: 14 }}>
          {i > 0 && <div style={{ display: 'flex' }}>·</div>}
          <div style={{ display: 'flex', fontWeight: i === 0 ? 700 : 400 }}>{part}</div>
        </div>
      ))}
    </div>
  )
}

/**
 * Up, down or a check, drawn: Figtree has no arrows nor ✓ and ✗, and a glyph it lacks would make
 * ImageResponse fetch an emoji font.
 */
export function ShareGlyph({
  glyph,
  size,
  color,
}: {
  glyph: 'up' | 'down' | 'check' | 'cross'
  size: number
  color: string
}) {
  const d = {
    up: 'M12 20V5M5 11l7-7 7 7',
    down: 'M12 4v15M5 13l7 7 7-7',
    check: 'M4 12.5l5 5L20 6.5',
    cross: 'M6 6l12 12M18 6L6 18',
  }[glyph]
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d={d} stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A community's avatar and handle in a row, as a post's card leads with it. */
export function ShareCommunity({
  handle,
  colorKey,
  person,
  size = 56,
}: {
  handle: string
  colorKey: string
  person: boolean
  size?: number
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <ShareAvatar handle={handle} colorKey={colorKey} src={null} size={size} round={person} />
      <div style={{ display: 'flex', fontSize: Math.round(size * 0.52), fontWeight: 700 }}>
        {handle}
      </div>
    </div>
  )
}

/** The logo, and where it was posted to the right: for the cards with more to show (poll, thesis). */
export function ShareHeader({
  logoSrc,
  community,
}: {
  logoSrc: string
  community: { handle: string; colorKey: string; person: boolean } | null
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <ShareLogo src={logoSrc} />
      {community && (
        <ShareCommunity
          handle={community.handle}
          colorKey={community.colorKey}
          person={community.person}
          size={48}
        />
      )}
    </div>
  )
}

/**
 * A page's card, as its header (specs/share-cards SC-14, SC-17): the banner, the avatar on its
 * edge, the name with what goes after it, two lines under it, and the numbers at the bottom with
 * the logo. A person's avatar is round; a community's, a rounded square.
 */
export function ShareHeroCard({
  logoSrc,
  bannerSrc,
  avatarSrc,
  colorKey,
  handle,
  round,
  title,
  mark,
  subtitle,
  line,
  footer,
}: {
  logoSrc: string
  bannerSrc: string | null
  avatarSrc: string | null
  colorKey: string
  /** For the avatar's initials. */
  handle: string
  round: boolean
  title: string
  /** After the title: a founder's dot. */
  mark?: ReactNode
  subtitle: string | null
  /** A headline or a description, already cut. */
  line: string | null
  footer: ReactNode
}) {
  return (
    <ShareFrame>
      <ShareBanner src={bannerSrc} colorKey={colorKey} height={210} />
      <div style={{ display: 'flex', gap: 32, padding: '0 72px' }}>
        <div style={{ display: 'flex', marginTop: -76 }}>
          <ShareAvatar
            handle={handle}
            colorKey={colorKey}
            src={avatarSrc}
            size={152}
            round={round}
            ring={6}
          />
        </div>
        <div
          style={{
            display: 'flex',
            flex: 1,
            minWidth: 0,
            flexDirection: 'column',
            gap: 4,
            paddingTop: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ display: 'flex', fontSize: 50, fontWeight: 700, letterSpacing: -1 }}>
              {title}
            </div>
            {mark}
          </div>
          {subtitle && (
            <div style={{ display: 'flex', fontSize: 28, color: C.mutedForeground }}>
              {subtitle}
            </div>
          )}
          {line && (
            <div
              style={{
                display: 'flex',
                marginTop: 8,
                fontSize: 27,
                lineHeight: 1.3,
                color: C.mutedForeground,
              }}
            >
              {line}
            </div>
          )}
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          marginTop: 'auto',
          padding: '0 72px 48px',
        }}
      >
        {footer}
        <ShareLogo src={logoSrc} height={36} />
      </div>
    </ShareFrame>
  )
}

/** The numbers of a page's card, side by side. */
export function ShareStats({ stats }: { stats: { value: string; label: string }[] }) {
  return (
    <div style={{ display: 'flex', gap: 64 }}>
      {stats.map((stat) => (
        <ShareStat key={stat.label} value={stat.value} label={stat.label} />
      ))}
    </div>
  )
}
