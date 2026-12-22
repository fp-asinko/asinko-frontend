import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { EditPanelMissing } from './edit-panel-missing'

describe('EditPanelMissing (specs/edit-group-preview EGP-17)', () => {
  it('lists what is missing', () => {
    renderWithIntl(<EditPanelMissing items={['headline', 'location', 'banner']} />)
    expect(screen.getByText('Missing: headline, location, and banner')).toBeInTheDocument()
  })

  it('says when all is there', () => {
    renderWithIntl(<EditPanelMissing items={[]} />)
    expect(screen.getByText('All complete')).toBeInTheDocument()
  })
})
