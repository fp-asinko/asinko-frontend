import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BugReportHero } from './bug-report-hero'

describe('BugReportHero (specs/beta BT-23)', () => {
  it('shows the title as the page heading and the intro, with the bug only as decoration', () => {
    const { container } = render(<BugReportHero title="Report a bug" intro="Tell us." />)
    expect(screen.getByRole('heading', { level: 1, name: 'Report a bug' })).toBeInTheDocument()
    expect(screen.getByText('Tell us.')).toBeInTheDocument()
    expect(container.querySelector('svg')?.closest('[aria-hidden]')).not.toBeNull()
  })
})
