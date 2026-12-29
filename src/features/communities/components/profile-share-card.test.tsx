import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProfileShareCard, type ProfileShareCardData } from './profile-share-card'

const data = (overrides: Partial<ProfileShareCardData> = {}): ProfileShareCardData => ({
  logoSrc: 'data:image/svg+xml;base64,AAAA',
  bannerSrc: null,
  avatarSrc: null,
  colorKey: 'maria',
  name: 'María Ruiz',
  handle: '@maria',
  founder: false,
  headline: 'On-chain analyst',
  stats: [
    { value: '74%', label: 'accuracy' },
    { value: '156', label: 'theses resolved' },
    { value: '12.4K', label: 'followers' },
  ],
  note: null,
  ...overrides,
})

describe('ProfileShareCard (specs/share-cards SC-14, SC-15)', () => {
  it('shows the header drawn and the track record', () => {
    render(<ProfileShareCard {...data()} />)
    expect(screen.getByText('María Ruiz')).toBeInTheDocument()
    expect(screen.getByText('@maria')).toBeInTheDocument()
    expect(screen.getByText('On-chain analyst')).toBeInTheDocument()
    expect(screen.getByText('74%')).toBeInTheDocument()
    expect(screen.getByText('theses resolved')).toBeInTheDocument()
    expect(screen.getByText('12.4K')).toBeInTheDocument()
  })

  it('uses the photo and banner it has, and the initials without them', () => {
    const { container, rerender } = render(<ProfileShareCard {...data()} />)
    expect(screen.getByText('MA')).toBeInTheDocument()
    rerender(
      <ProfileShareCard
        {...data({ avatarSrc: 'data:image/png;base64,AV', bannerSrc: 'data:image/png;base64,BN' })}
      />,
    )
    expect(container.querySelector('img[src="data:image/png;base64,AV"]')).toBeInTheDocument()
    expect(container.querySelector('img[src="data:image/png;base64,BN"]')).toBeInTheDocument()
  })

  it('marks a founder with the dot', () => {
    const { container } = render(<ProfileShareCard {...data({ founder: true })} />)
    expect(container.querySelector('[data-founder]')).toBeInTheDocument()
  })

  it('says so when there are no resolved theses yet', () => {
    render(
      <ProfileShareCard
        {...data({
          stats: [{ value: '3', label: 'followers' }],
          note: 'No resolved theses yet',
          headline: null,
        })}
      />,
    )
    expect(screen.getByText('No resolved theses yet')).toBeInTheDocument()
    expect(screen.queryByText('accuracy')).toBeNull()
  })
})
