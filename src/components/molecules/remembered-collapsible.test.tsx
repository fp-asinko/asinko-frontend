import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { parseClosed, SIDEBAR_CLOSED_COOKIE } from '@/lib/sidebar-closed'
import { RememberedCollapsible } from './remembered-collapsible'

const closed = () =>
  parseClosed(
    document.cookie
      .split('; ')
      .find((pair) => pair.startsWith(`${SIDEBAR_CLOSED_COOKIE}=`))
      ?.split('=')[1],
  )

function Section({ name, defaultOpen = true }: { name: string; defaultOpen?: boolean }) {
  return (
    <RememberedCollapsible cookie={SIDEBAR_CLOSED_COOKIE} name={name} defaultOpen={defaultOpen}>
      <CollapsibleTrigger>{name}</CollapsibleTrigger>
      <CollapsibleContent>Items of {name}</CollapsibleContent>
    </RememberedCollapsible>
  )
}

afterEach(() => {
  document.cookie = `${SIDEBAR_CLOSED_COOKIE}=; path=/; max-age=0`
})

describe('RememberedCollapsible (specs/sidebar-sections SS-08)', () => {
  it('remembers folding and unfolding, one key per section', async () => {
    render(
      <>
        <Section name="groups" />
        <Section name="people" />
      </>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'groups' }))
    expect(closed()).toEqual(['groups'])
    await userEvent.click(screen.getByRole('button', { name: 'people' }))
    expect(closed()).toEqual(['groups', 'people'])
    await userEvent.click(screen.getByRole('button', { name: 'groups' }))
    expect(closed()).toEqual(['people'])
  })

  it('starts as the server says', () => {
    render(<Section name="groups" defaultOpen={false} />)
    expect(screen.getByRole('button', { name: 'groups' })).toHaveAttribute('aria-expanded', 'false')
  })
})
