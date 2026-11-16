import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { ThesisBadge } from './thesis-badge'

describe('ThesisBadge (specs/thesis-ticket TK-01)', () => {
  it('says Thesis', () => {
    renderWithIntl(<ThesisBadge />)
    expect(screen.getByText('Thesis')).not.toHaveClass('sr-only')
  })

  it('keeps its word for screen readers when only its icon shows', () => {
    renderWithIntl(<ThesisBadge iconOnly />)
    expect(screen.getByText('Thesis')).toHaveClass('sr-only')
  })
})
