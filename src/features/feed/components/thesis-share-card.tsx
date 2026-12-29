import type { ReactNode } from 'react'
import {
  ShareAvatar,
  ShareByline,
  ShareFrame,
  ShareGlyph,
  ShareHeader,
} from '@/components/organisms/share-image/parts'
import { SHARE_COLORS as C, SHARE_LEVELS } from '@/lib/share-image/colors'
import type { ThesisTicketState } from '@/lib/theses/ticket.types'

/** What a thesis's share image shows (specs/share-cards SC-12, SC-13): translated and formatted. */
export type ThesisShareCardData = {
  logoSrc: string
  /** Its claim, or its bet in words, already cut. */
  claim: string
  community: { handle: string; colorKey: string; person: boolean } | null
  /** null for a qualitative thesis (TK-08). */
  asset: { label: string; symbol: string; logoSrc: string | null } | null
  conviction: { label: string; level: 1 | 2 | 3 | 4; name: string }
  /** null without a target. */
  target: {
    label: string
    direction: 'above' | 'below' | 'equals'
    /** "Above $150,000". */
    value: string
  } | null
  /** The lower stub: "Deadline" and its date, or "Result" and how it ended. */
  standing: { label: string; value: string }
  state: ThesisTicketState
  /** The stamp's word ("Correct"), for a closed thesis; null while open. */
  stamp: string | null
  /** "@maria", "72% accuracy". */
  byline: (string | null)[]
}

/** Correct and incorrect in their tints, the rest in gray (specs/thesis-identity TI-14). */
function stampColors(state: ThesisTicketState) {
  if (state === 'correct') return { background: C.accuracyHigh, color: C.accuracyHighForeground }
  if (state === 'incorrect') return { background: C.accuracyLow, color: C.accuracyLowForeground }
  return { background: C.background, color: C.mutedForeground }
}

const LABEL = { display: 'flex', fontSize: 22, color: C.mutedForeground } as const
const VALUE = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  fontSize: 32,
  fontWeight: 700,
} as const

function Cell({ label, children, last }: { label: string; children: ReactNode; last?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        flex: 1,
        minWidth: 0,
        flexDirection: 'column',
        gap: 10,
        padding: '22px 28px',
        ...(last ? {} : { borderRight: `2px solid ${C.border}` }),
      }}
    >
      <div style={LABEL}>{label}</div>
      {children}
    </div>
  )
}

/** The perforation between the stubs, as the app's ticket (`ticket-stub-*` in globals.css). */
function Perforation() {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 20px' }}>
      {Array.from({ length: 42 }, (_, i) => (
        <div key={i} style={{ display: 'flex', width: 12, height: 2, background: C.border }} />
      ))}
    </div>
  )
}

/**
 * A thesis's image for other apps (specs/share-cards SC-12, SC-13): its claim and the app's ticket,
 * the asset, the conviction's bars and the target in green or red with its arrow and its word (the
 * color is never the only sign), then the deadline, or how it ended with its stamp.
 */
export function ThesisShareCard({
  logoSrc,
  claim,
  community,
  asset,
  conviction,
  target,
  standing,
  state,
  stamp,
  byline,
}: ThesisShareCardData) {
  const tone = target
    ? target.direction === 'above'
      ? C.bullishText
      : target.direction === 'below'
        ? C.bearish
        : C.foreground
    : C.foreground
  const stampStyle = stampColors(state)
  return (
    <ShareFrame style={{ justifyContent: 'space-between', padding: '52px 72px 48px' }}>
      <ShareHeader logoSrc={logoSrc} community={community} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
        <div
          style={{
            display: 'flex',
            fontSize: 46,
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: -1,
          }}
        >
          {claim}
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 20,
            border: `2px solid ${C.border}`,
            background: C.surface,
          }}
        >
          <div style={{ display: 'flex' }}>
            {asset && (
              <Cell label={asset.label}>
                <div style={VALUE}>
                  <ShareAvatar
                    handle={asset.symbol}
                    colorKey={asset.symbol}
                    src={asset.logoSrc}
                    size={38}
                    round
                  />
                  <div style={{ display: 'flex' }}>${asset.symbol}</div>
                </div>
              </Cell>
            )}
            <Cell label={conviction.label} last={!target}>
              <div style={VALUE}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5 }}>
                  {SHARE_LEVELS.map((color, i) => (
                    <div
                      key={color}
                      style={{
                        display: 'flex',
                        width: 10,
                        height: 14 + i * 7,
                        borderRadius: 3,
                        background:
                          i < conviction.level ? SHARE_LEVELS[conviction.level - 1] : C.border,
                      }}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex' }}>{conviction.name}</div>
              </div>
            </Cell>
            {target && (
              <Cell label={target.label} last>
                <div style={{ ...VALUE, color: tone }}>
                  {target.direction !== 'equals' && (
                    <ShareGlyph
                      glyph={target.direction === 'above' ? 'up' : 'down'}
                      size={30}
                      color={tone}
                    />
                  )}
                  <div style={{ display: 'flex' }}>{target.value}</div>
                </div>
              </Cell>
            )}
          </div>
          <Perforation />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '18px 28px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
              <div style={LABEL}>{standing.label}</div>
              <div style={{ display: 'flex', fontSize: 26, fontWeight: 700 }}>{standing.value}</div>
            </div>
            {stamp && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '4px 14px',
                  borderRadius: 8,
                  border: `3px solid ${stampStyle.color}`,
                  ...stampStyle,
                  fontSize: 22,
                  fontWeight: 700,
                  letterSpacing: 3,
                  textTransform: 'uppercase',
                  transform: 'rotate(-6deg)',
                }}
              >
                {(state === 'correct' || state === 'incorrect') && (
                  <ShareGlyph
                    glyph={state === 'correct' ? 'check' : 'cross'}
                    size={20}
                    color={stampStyle.color}
                  />
                )}
                {stamp}
              </div>
            )}
          </div>
        </div>
      </div>
      <ShareByline parts={byline} />
    </ShareFrame>
  )
}
