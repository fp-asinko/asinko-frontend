import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { WidgetDraft } from '../../../lib/widget-drafts'
import { ABOUT } from './widgets-preview.fixture'
import { WidgetsPreview } from './widgets-preview'

const text: WidgetDraft = { key: 't', type: 'TEXT', title: 'Welcome', body: '**Hi**\nthere' }
const rules: WidgetDraft = {
  key: 'r',
  type: 'RULES',
  title: '',
  rules: [{ title: 'Be kind', description: '' }],
}
const community: WidgetDraft = {
  key: 'c',
  type: 'COMMUNITIES',
  title: 'Friends',
  communities: [{ id: '1', handle: '#macro', slug: 'Macro', avatarUrl: null }],
}

function render(drafts: WidgetDraft[], editing?: string) {
  renderWithIntl(
    <WidgetsPreview
      about={ABOUT}
      drafts={drafts}
      editing={editing}
      label="How your column looks"
    />,
  )
  return screen.getByRole('region', { name: 'How your column looks' })
}

describe('WidgetsPreview (specs/edit-widgets-style EW-07 to EW-09, EW-11)', () => {
  it('draws the details and each widget in order, hidden from the screen reader but its name', () => {
    const preview = render([text, community, rules])
    const titles = [...preview.querySelectorAll('h2')].map((title) => title.textContent)
    expect(titles).toEqual(['Trading on chain', 'Welcome', 'Friends', 'Rules'])
    expect(preview.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(preview.firstElementChild).toHaveAttribute('inert')
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('shows a text as plain text, and lists the chosen communities', () => {
    const preview = render([text, community])
    expect(preview).toHaveTextContent('**Hi**')
    expect(preview).toHaveTextContent('#macro')
  })

  it('takes the rules text out of the details while there is a Rules widget, and offers no "Turn into a widget"', () => {
    expect(render([text])).toHaveTextContent('Be kind')
    expect(screen.queryByText('Turn into a widget')).toBeNull()
  })

  it('outlines the widget being edited', () => {
    const preview = render([text, rules], 'r')
    expect(preview.querySelector('[data-editing]')).toHaveTextContent('Be kind')
  })
})
