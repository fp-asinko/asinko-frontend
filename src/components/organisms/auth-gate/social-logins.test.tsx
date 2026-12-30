import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { setPathname } from '@/test/navigation-mock'
import { SocialLogins } from './social-logins'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const google = vi.hoisted(() => ({ on: true }))
vi.mock('@/lib/google-login', () => ({ googleLoginEnabled: () => google.on }))

describe('SocialLogins (specs/auth AU-10, AU-12)', () => {
  it('shows nothing while Google is turned off (specs/launch-0104 LA-50)', () => {
    google.on = false
    const { container } = renderWithIntl(<SocialLogins landing="page" />)
    expect(container).toBeEmptyDOMElement()
    google.on = true
  })

  it('offers Google back to this page, with where a new account lands', () => {
    setPathname('/hub/macro')
    renderWithIntl(<SocialLogins landing="page" />)
    expect(screen.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute(
      'href',
      '/auth/google?next=%2Fen%2Fhub%2Fmacro&landing=page',
    )
  })

  it('goes back to `next` when given', () => {
    renderWithIntl(<SocialLogins next="/en/settings" landing="page" />)
    expect(screen.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute(
      'href',
      expect.stringContaining('next=%2Fen%2Fsettings'),
    )
  })

  it('offers no other network: Reddit left (specs/backend-answer-1223 BA-15)', () => {
    renderWithIntl(<SocialLogins landing="page" />)
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByText(/Reddit/)).toBeNull()
  })
})
