import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { RightColumn } from './right-column'

describe('RightColumn (RC-01, specs/community-widgets CW-02)', () => {
  it('shows what the page brings, without a footer: the shell adds it (specs/sidebar-resources RS-13)', () => {
    renderWithIntl(
      <RightColumn>
        <section aria-label="Lead" />
      </RightColumn>,
    )
    expect(screen.getByRole('region', { name: 'Lead' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Rules' })).toBeNull()
  })

  it('brings neither the season tokens nor an invitation by itself', () => {
    renderWithIntl(<RightColumn />)
    expect(screen.queryByRole('region', { name: 'Post well. Get paid.' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'New to Asinko?' })).toBeNull()
  })
})
