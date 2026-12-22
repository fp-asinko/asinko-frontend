import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { ProfilePreview } from './profile-preview'

const profile = {
  username: 'maria',
  displayName: 'María Pérez',
  headline: 'Macro and rates',
  city: 'Santiago',
  countryCode: 'CL',
  bio: 'Twenty years reading the Fed.',
  avatarUrl: null,
  bannerUrl: null,
}

describe('ProfilePreview (specs/edit-group-preview EGP-11)', () => {
  it('shows the name, the @username, the headline, where and the bio', () => {
    renderWithIntl(<ProfilePreview {...profile} />)
    const preview = screen.getByRole('region', { name: 'Preview' })
    expect(preview).toHaveTextContent('María Pérez')
    expect(preview).toHaveTextContent('@maria')
    expect(preview).toHaveTextContent('Macro and rates')
    expect(preview).toHaveTextContent('Santiago, Chile')
    expect(screen.getByText('Twenty years reading the Fed.')).toHaveClass('line-clamp-3')
    expect(screen.getByTestId('identity-banner')).toBeInTheDocument()
  })

  it('without a name nor a headline, says what goes there in gray (EGP-16)', () => {
    renderWithIntl(
      <ProfilePreview {...profile} displayName="" headline="" city="" countryCode="" bio="" />,
    )
    const preview = screen.getByRole('region', { name: 'Preview' })
    expect(screen.getByText('Your name')).toHaveClass('text-muted-foreground')
    expect(screen.getByText('What you analyze')).toHaveClass('text-muted-foreground')
    expect(screen.getAllByText('@maria')).toHaveLength(1)
    expect(preview).not.toHaveTextContent('Santiago')
  })

  it('draws the actions over the banner and the photo (EGP-13)', () => {
    renderWithIntl(
      <ProfilePreview
        {...profile}
        bannerAction={<button type="button">Change banner</button>}
        avatarAction={<button type="button">Change photo</button>}
      />,
    )
    expect(screen.getByRole('button', { name: 'Change banner' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change photo' })).toBeInTheDocument()
  })
})
