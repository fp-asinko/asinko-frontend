import { ShareByline, ShareFrame, ShareHeader } from '@/components/organisms/share-image/parts'
import { SHARE_COLORS as C } from '@/lib/share-image/colors'

/** One option as the card draws it: its share (0–1) and its label in the link's language. */
export type PollShareOption = {
  label: string
  /** null while the results are hidden, or without votes: no bar and no percentage. */
  share: number | null
  /** "62%", formatted; null with `share`. */
  percent: string | null
  leading: boolean
}

export type PollShareCardData = {
  logoSrc: string
  question: string
  /** At most three, already chosen and cut (SC-10). */
  options: PollShareOption[]
  /** "+2 more options", or null. */
  more: string | null
  community: { handle: string; colorKey: string; person: boolean } | null
  author: string | null
  /** "1,204 votes", formatted. */
  stats: string
}

/**
 * A poll's image for other apps (specs/share-cards SC-10, SC-11): the question and up to three
 * options as the app's boxes, each filled to its share, the leading one in bold. Without results
 * the options alone. The user's text goes in as text (SP-07).
 */
export function PollShareCard({
  logoSrc,
  question,
  options,
  more,
  community,
  author,
  stats,
}: PollShareCardData) {
  return (
    <ShareFrame style={{ justifyContent: 'space-between', padding: '56px 72px 52px' }}>
      <ShareHeader logoSrc={logoSrc} community={community} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div
          style={{
            display: 'flex',
            fontSize: 48,
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: -1,
          }}
        >
          {question}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {options.map((option, i) => (
            <div
              key={i}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                height: 62,
                padding: '0 24px',
                borderRadius: 14,
                overflow: 'hidden',
                background: C.surface,
                fontSize: 28,
                fontWeight: option.leading ? 700 : 400,
                color: option.leading || option.share === null ? C.foreground : C.mutedForeground,
              }}
            >
              {option.share !== null && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${Math.round(option.share * 100)}%`,
                    // --primary at 10 %, as the app's bars (design-system.md § Encuestas).
                    background: 'rgba(23, 24, 26, 0.1)',
                  }}
                />
              )}
              <div style={{ display: 'flex' }}>{option.label}</div>
              {option.percent && <div style={{ display: 'flex' }}>{option.percent}</div>}
            </div>
          ))}
          {more && (
            <div style={{ display: 'flex', fontSize: 24, color: C.mutedForeground }}>{more}</div>
          )}
        </div>
      </div>
      <ShareByline parts={[author, stats]} />
    </ShareFrame>
  )
}
