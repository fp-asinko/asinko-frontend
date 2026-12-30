import { screen } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { renderWithIntl } from '@/test/render-with-intl'
import { AcceptTerms } from './accept-terms'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

function Terms() {
  const { control } = useForm<{ accepted: boolean }>({ defaultValues: { accepted: false } })
  return <AcceptTerms id="accepted" control={control} />
}

describe('AcceptTerms (specs/auth AU-05, specs/launch-0104 LA-11)', () => {
  it('opens the published pages in another tab, so what was written stays', () => {
    renderWithIntl(
      <AuthGateProvider signedIn={false} legalPublished>
        <Terms />
      </AuthGateProvider>,
    )
    for (const [name, href] of [
      ['Terms', '/terms'],
      ['Privacy Policy', '/privacy'],
    ]) {
      const link = screen.getByRole('link', { name })
      expect(link).toHaveAttribute('href', href)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
  })

  it('says "Coming soon" until they are published (LA-13)', () => {
    renderWithIntl(
      <AuthGateProvider signedIn={false}>
        <Terms />
      </AuthGateProvider>,
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByRole('button', { name: 'Terms' })).toHaveAttribute('aria-disabled', 'true')
  })
})
