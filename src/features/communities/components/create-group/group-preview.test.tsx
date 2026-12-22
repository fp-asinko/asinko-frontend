import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { GroupPreview } from './group-preview'

const group = {
  handle: 'options-flow',
  name: 'Options Flow',
  description: 'Calls, puts and spreads.',
  avatarUrl: null,
  bannerUrl: null,
}

describe('GroupPreview (specs/community-create CG-08)', () => {
  it('shows the handle, the name and the description, with the ✓ of a member (EGP-05)', () => {
    renderWithIntl(<GroupPreview {...group} />)
    const preview = screen.getByRole('region', { name: 'Preview' })
    expect(preview).toHaveTextContent('#options-flow')
    expect(preview).toHaveTextContent('Options Flow')
    expect(screen.getByText('Calls, puts and spreads.')).toHaveClass('line-clamp-3')
    expect(preview).not.toHaveTextContent('Joined')
    expect(preview.querySelector('svg.lucide-check')).not.toBeNull()
  })

  it('without a handle yet, a placeholder in gray and no description', () => {
    renderWithIntl(<GroupPreview {...group} handle="" name="" description="" />)
    const preview = screen.getByRole('region', { name: 'Preview' })
    expect(preview).toHaveTextContent('#your-group')
    expect(screen.getByText('your-group')).toHaveClass('text-muted-foreground')
    // A # in the avatar, not the initials of the placeholder (CG-17).
    expect(preview).toHaveTextContent(/^Preview#/)
  })

  it('shows the images chosen, or the color of its handle', () => {
    const { rerender } = renderWithIntl(<GroupPreview {...group} />)
    expect(screen.getByTestId('identity-banner')).toHaveAttribute('data-color')
    rerender(<GroupPreview {...group} bannerUrl="blob:banner" avatarUrl="blob:photo" />)
    expect(screen.getByTestId('identity-banner')).not.toHaveAttribute('data-color')
    expect(screen.getByTestId('identity-banner').querySelector('img')).toHaveAttribute(
      'src',
      'blob:banner',
    )
  })

  it('shows the rules in four lines and the website, as the group page details', () => {
    renderWithIntl(<GroupPreview {...group} rules={'No spam.\nBe kind.'} website="example.com" />)
    const preview = screen.getByRole('region', { name: 'Preview' })
    expect(preview).toHaveTextContent('Group rules')
    expect(screen.getByText(/No spam./)).toHaveClass('line-clamp-4')
    expect(preview).toHaveTextContent('example.com')
    // A preview: the website is not a link yet.
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('leaves the details out without rules nor website', () => {
    renderWithIntl(<GroupPreview {...group} />)
    expect(screen.getByRole('region', { name: 'Preview' })).not.toHaveTextContent('Group rules')
  })

  describe('compact (specs/edit-group-preview EGP-04)', () => {
    it('is one row: the photo, the handle, the name, two lines of description and the ✓', () => {
      renderWithIntl(
        <GroupPreview {...group} size="compact" rules="No spam." website="example.com" />,
      )
      const preview = screen.getByRole('region', { name: 'Preview' })
      expect(preview).toHaveTextContent('#options-flow')
      expect(preview).toHaveTextContent('Options Flow')
      expect(screen.getByText('Calls, puts and spreads.')).toHaveClass('line-clamp-2')
      expect(preview.querySelector('svg.lucide-check')).not.toBeNull()
      // No banner, no label and no details: the image editor below shows the banner.
      expect(screen.queryByTestId('identity-banner')).toBeNull()
      expect(preview).not.toHaveTextContent('Group rules')
      expect(preview).not.toHaveTextContent('example.com')
    })

    it('without a name, the # of a group without one (EGP-06)', () => {
      renderWithIntl(<GroupPreview {...group} name="" description="" size="compact" />)
      expect(screen.getByRole('region', { name: 'Preview' })).toHaveTextContent(/^#/)
    })
  })

  it('panel: no label of its own, the dark panel says what it is (specs/edit-group-preview)', () => {
    renderWithIntl(<GroupPreview {...group} size="panel" />)
    const preview = screen.getByRole('region', { name: 'Preview' })
    expect(preview).not.toHaveTextContent(/^Preview/)
    expect(screen.getByTestId('identity-banner')).toHaveClass('aspect-5/1')
  })
})
