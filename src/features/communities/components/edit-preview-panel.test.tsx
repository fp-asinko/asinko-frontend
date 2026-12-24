import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { edgeLine, EditPreviewPanel, PreviewToggle } from './edit-preview-panel'

describe('EditPreviewPanel (specs/edit-windows-light EL-01 to EL-03)', () => {
  it('is a gray panel with a line, its label and the preview, without the logo', () => {
    renderWithIntl(
      <EditPreviewPanel label="How others see you" close={<button type="button">Close</button>}>
        <p>The card</p>
      </EditPreviewPanel>,
    )
    const panel = screen.getByRole('complementary')
    expect(panel).toHaveClass('hidden', 'lg:flex', 'bg-surface', 'border-l')
    expect(panel).toHaveTextContent('How others see you')
    expect(panel).toHaveTextContent('The card')
    expect(panel).not.toHaveTextContent('Asinko')
    // The ✕ first: the keyboard reaches it before the preview.
    expect(panel.firstElementChild).toHaveTextContent('Close')
  })
})

describe('PreviewToggle (EL-13, EL-15)', () => {
  it('says what it does, and hands the next state', async () => {
    const onChange = vi.fn()
    const { rerender } = renderWithIntl(
      <PreviewToggle previewing={false} onPreviewingChange={onChange} />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Preview' }))
    expect(onChange).toHaveBeenCalledWith(true)
    rerender(<PreviewToggle previewing onPreviewingChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Edit' })).toHaveClass('lg:hidden')
  })
})

describe('edgeLine (EL-07)', () => {
  it('is a line only while content scrolls under it', () => {
    expect(edgeLine(true)).toContain('border-border')
    expect(edgeLine(false)).toContain('border-transparent')
  })
})
