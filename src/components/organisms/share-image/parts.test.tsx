import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  identityGradient,
  initials,
  ShareAvatar,
  ShareByline,
  ShareGlyph,
  ShareHeroCard,
  ShareStats,
} from './parts'

const LOGO = 'data:image/svg+xml;base64,AAAA'

describe('share card parts (specs/share-cards § 2)', () => {
  it('takes two letters of a handle, without its symbol', () => {
    expect(initials('#macro')).toBe('MA')
    expect(initials('$btc')).toBe('BT')
    expect(initials('@j')).toBe('J')
  })

  it('draws the same identity gradient for the same key', () => {
    expect(identityGradient('macro')).toBe(identityGradient('macro'))
    expect(identityGradient('macro')).toMatch(
      /^linear-gradient\(135deg, #[0-9a-f]{6}, #[0-9a-f]{6}\)$/,
    )
  })

  it('shows an avatar’s picture, or its initials without one', () => {
    const { container, rerender } = render(
      <ShareAvatar
        handle="@maria"
        colorKey="maria"
        src="data:image/png;base64,AA"
        size={64}
        round
      />,
    )
    expect(container.querySelector('img')).toHaveAttribute('src', 'data:image/png;base64,AA')
    rerender(<ShareAvatar handle="#macro" colorKey="macro" src={null} size={100} round={false} />)
    expect(screen.getByText('MA')).toHaveStyle({ borderRadius: '22px' })
  })

  it('never sets a style key to undefined: ImageResponse would read it as text', () => {
    render(<ShareAvatar handle="#macro" colorKey="macro" src={null} size={64} round />)
    expect(screen.getByText('MA').getAttribute('style')).not.toMatch(/border:/)
  })

  it('joins a byline with dots, leaving out what is missing', () => {
    render(<ShareByline parts={['@maria', null, '6 comments']} />)
    expect(screen.getByText('@maria')).toBeInTheDocument()
    expect(screen.getByText('6 comments')).toBeInTheDocument()
    expect(screen.getAllByText('·')).toHaveLength(1)
  })

  it('draws its arrows and marks, since the font has none', () => {
    const { container } = render(<ShareGlyph glyph="up" size={24} color="#17853b" />)
    expect(container.querySelector('path')).toHaveAttribute('stroke', '#17853b')
  })

  it('lays a page’s card out as its header, with its numbers and the logo', () => {
    const { container } = render(
      <ShareHeroCard
        logoSrc={LOGO}
        bannerSrc={null}
        avatarSrc={null}
        colorKey="macro"
        handle="#macro"
        round={false}
        title="#macro"
        subtitle="Macro"
        line="Rates and liquidity"
        footer={<ShareStats stats={[{ value: '9,640', label: 'members' }]} />}
      />,
    )
    expect(screen.getByText('#macro')).toBeInTheDocument()
    expect(screen.getByText('Macro')).toBeInTheDocument()
    expect(screen.getByText('Rates and liquidity')).toBeInTheDocument()
    expect(screen.getByText('9,640')).toBeInTheDocument()
    expect(container.querySelector(`img[src="${LOGO}"]`)).toBeInTheDocument()
  })
})
