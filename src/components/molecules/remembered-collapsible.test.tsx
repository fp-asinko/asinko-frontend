import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { parseRemembered, SIDEBAR_CLOSED_COOKIE } from '@/lib/sidebar-closed'
import { RememberedCollapsible } from './remembered-collapsible'

const closed = () =>
  parseRemembered(
    document.cookie
      .split('; ')
      .find((pair) => pair.startsWith(`${SIDEBAR_CLOSED_COOKIE}=`))
      ?.split('=')[1],
  )

function Section({
  name,
  defaultOpen = true,
  initialOpen,
}: {
  name: string
  defaultOpen?: boolean
  initialOpen?: boolean
}) {
  return (
    <RememberedCollapsible
      cookie={SIDEBAR_CLOSED_COOKIE}
      name={name}
      defaultOpen={defaultOpen}
      initialOpen={initialOpen}
    >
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

  it('remembers opening one that starts folded, and forgets it when folded again (specs/sidebar-resources RS-03)', async () => {
    render(<Section name="resources" defaultOpen={false} initialOpen={false} />)
    await userEvent.click(screen.getByRole('button', { name: 'resources' }))
    expect(closed()).toEqual(['resources'])
    await userEvent.click(screen.getByRole('button', { name: 'resources' }))
    expect(closed()).toEqual([])
  })

  it('starts as the server says', () => {
    render(<Section name="groups" defaultOpen={false} />)
    expect(screen.getByRole('button', { name: 'groups' })).toHaveAttribute('aria-expanded', 'false')
  })
})
