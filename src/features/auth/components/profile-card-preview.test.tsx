import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { ProfileCardPreview } from './profile-card-preview'

describe('ProfileCardPreview (specs/onboarding OB3-03)', () => {
  it('shows the name above the @username, under its caption', () => {
    renderWithIntl(
      <ProfileCardPreview username="ana" displayName="Ana" avatarUrl={null} bannerUrl={null} />,
    )
    const card = screen.getByRole('figure', { name: 'How others see you' })
    expect(card).toHaveTextContent('Ana@ana')
    expect(screen.getByTestId('identity-banner')).toBeInTheDocument()
  })

  it('shows only the @username without a name, and the chosen images', () => {
    const { container } = renderWithIntl(
      <ProfileCardPreview
        username="ana"
        displayName={null}
        avatarUrl="blob:photo"
        bannerUrl="blob:banner"
      />,
    )
    expect(screen.getByRole('figure')).toHaveTextContent(/^How others see you@ana$/)
    const images = [...container.querySelectorAll('img')].map((img) => img.getAttribute('src'))
    expect(images).toEqual(['blob:banner', 'blob:photo'])
  })

  it('holds a place while there is no username yet', () => {
    renderWithIntl(
      <ProfileCardPreview username="" displayName={null} avatarUrl={null} bannerUrl={null} />,
    )
    expect(screen.getByRole('figure')).toHaveTextContent('@…')
  })
})
