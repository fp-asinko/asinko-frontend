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

  it('without a name, the @username is the title, said once; nothing empty is drawn', () => {
    renderWithIntl(
      <ProfilePreview {...profile} displayName="" headline="" city="" countryCode="" bio="" />,
    )
    const preview = screen.getByRole('region', { name: 'Preview' })
    expect(screen.getAllByText('@maria')).toHaveLength(1)
    expect(preview).not.toHaveTextContent('Santiago')
  })

  it('compact: one row, without banner, place nor bio', () => {
    renderWithIntl(<ProfilePreview {...profile} size="compact" />)
    const preview = screen.getByRole('region', { name: 'Preview' })
    expect(preview).toHaveTextContent('Macro and rates')
    expect(preview).not.toHaveTextContent('Santiago')
    expect(preview).not.toHaveTextContent('Twenty years')
    expect(screen.queryByTestId('identity-banner')).toBeNull()
  })
})
