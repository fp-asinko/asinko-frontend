import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LegalHeader } from './legal-header'

describe('LegalHeader (specs/legal-pages-polish LP-03)', () => {
  it('shows the title as the h1 and the date as small text under it', () => {
    render(<LegalHeader title="Privacy Policy" dateLine="Effective date: January 4, 2027" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument()
    const date = screen.getByText('Effective date: January 4, 2027')
    expect(date.tagName).toBe('P')
    expect(date).toHaveClass('type-meta', 'text-muted-foreground')
  })
})
