import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { BugReportLoader, FormSkeleton } from './bug-report-loader'

vi.mock('./bug-report-form', () => ({ BugReportForm: () => null }))

describe('FormSkeleton (specs/beta BT-22)', () => {
  it('is hidden from screen readers and has no email box by default', () => {
    render(<FormSkeleton />)
    expect(screen.getByTestId('bug-report-skeleton')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryByTestId('bug-report-skeleton-email')).toBeNull()
  })

  it("keeps the email field's place while the form loads without a session", () => {
    const texts = {} as never
    const { unmount } = render(<BugReportLoader texts={texts} askEmail />)
    expect(screen.getByTestId('bug-report-skeleton-email')).toBeInTheDocument()
    unmount()
    render(<BugReportLoader texts={texts} askEmail={false} />)
    expect(screen.queryByTestId('bug-report-skeleton-email')).toBeNull()
  })
})
