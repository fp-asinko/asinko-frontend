import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Dialog, DialogContent, DialogTitle } from './dialog'

// asinko: the `overlay` prop (specs/profile-edit-flow EF-12, specs/direct-messages DM-04).
describe('DialogContent overlay', () => {
  it('draws the backdrop by default', () => {
    render(
      <Dialog open>
        <DialogContent closeLabel="Close">
          <DialogTitle>Window</DialogTitle>
        </DialogContent>
      </Dialog>,
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="dialog-overlay"]')).not.toBeNull()
  })

  it('leaves the page uncovered with "none"', () => {
    render(
      <Dialog open modal={false}>
        <DialogContent overlay="none" showCloseButton={false}>
          <DialogTitle>Window</DialogTitle>
        </DialogContent>
      </Dialog>,
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="dialog-overlay"]')).toBeNull()
  })
})
