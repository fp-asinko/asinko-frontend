import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { NotifyLaunchButton } from './notify-launch-button'
import { SeasonTokensBanner } from './season-tokens-banner'

vi.mock('@/components/organisms/auth-gate', () => ({
  useAuthGate: () => ({ requireAccount: () => true, openGate: () => {} }),
}))
vi.mock('../actions/join-waitlist.action', () => ({ joinWaitlist: vi.fn() }))

describe('SeasonTokensBanner (specs/season-tokens-banner)', () => {
  it('announces the tokens under its own heading, coming soon, with the button (ST-04)', () => {
    renderWithIntl(<SeasonTokensBanner notify={<NotifyLaunchButton status="open" />} />)
    const region = screen.getByRole('region', { name: 'Post well. Get paid.' })
    expect(screen.getAllByRole('heading')).toHaveLength(1)
    expect(region).toHaveTextContent('Tokens')
    expect(region).toHaveTextContent('Coming soon')
    expect(region).toHaveTextContent('Creator Program members will be able to exchange')
    expect(screen.getByRole('button', { name: 'Notify me at launch' })).toBeInTheDocument()
  })

  it('shows the title alone without its button: the text goes with it (ST-17)', () => {
    renderWithIntl(<SeasonTokensBanner />)
    const region = screen.getByRole('region', { name: 'Post well. Get paid.' })
    expect(region).toHaveTextContent('Coming soon')
    expect(region).not.toHaveTextContent('Creator Program')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('hides the hexagon from screen readers and has no close button (ST-05, ST-07)', () => {
    const { container } = renderWithIntl(
      <SeasonTokensBanner notify={<NotifyLaunchButton status="open" />} />,
    )
    for (const svg of container.querySelectorAll('svg')) {
      expect(svg).toHaveAttribute('aria-hidden')
    }
    expect(screen.queryByRole('button', { name: /close/i })).not.toBeInTheDocument()
  })

  it('is a light card in both themes, with the title at the post size (specs/launch-0104 LA-60, specs/promo-carousel PC-01)', () => {
    renderWithIntl(<SeasonTokensBanner />)
    const region = screen.getByRole('region', { name: 'Post well. Get paid.' })
    expect(region).toHaveClass('bg-surface', 'text-foreground', 'p-4')
    expect(region.className).not.toMatch(/bg-primary|dark:/)
    expect(screen.getByRole('heading')).toHaveClass('type-post-title')
  })

  it('never shows a balance or a number (RC-02 Q1)', () => {
    renderWithIntl(<SeasonTokensBanner notify={<NotifyLaunchButton status="open" />} />)
    expect(screen.getByRole('region').textContent).not.toMatch(/\d/)
  })

  it('shows "on the list" when already joined (ST-10)', () => {
    renderWithIntl(<SeasonTokensBanner notify={<NotifyLaunchButton status="joined" />} />)
    expect(screen.getByRole('region')).toHaveTextContent("You're on the list")
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('is translated (ST-14)', () => {
    renderWithIntl(<SeasonTokensBanner notify={<NotifyLaunchButton status="open" />} />, {
      locale: 'pt',
    })
    expect(
      screen.getByRole('heading', { name: 'Publique bem. Seja recompensado.' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Em breve')).toBeInTheDocument()
  })
})
