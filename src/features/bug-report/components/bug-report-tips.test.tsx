import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { BugReportTips } from './bug-report-tips'

vi.mock('next-intl/server', () => ({
  getTranslations: async () => (key: string) => key,
}))

describe('BugReportTips (specs/beta BT-25)', () => {
  it('lists the four tips in order under its heading, then the note', async () => {
    render(await BugReportTips())
    const section = screen.getByRole('region', { name: 'title' })
    const items = within(section).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(['steps', 'saw', 'expected', 'device'])
    expect(within(section).getByText('note')).toBeInTheDocument()
  })
})
