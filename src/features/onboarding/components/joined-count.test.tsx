import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { JoinedProvider, useJoined } from '@/components/organisms/join'
import { renderWithIntl } from '@/test/render-with-intl'
import { JoinedCount } from './joined-count'

/** Joins a community through the shared state, as the toggle does. */
function Mark({ slug }: { slug: string }) {
  const joined = useJoined()
  return (
    <button type="button" onClick={() => joined.mark(slug)}>
      {slug}
    </button>
  )
}

describe('JoinedCount (specs/onboarding OB-07)', () => {
  it('counts only the suggested groups joined in this visit, out loud', async () => {
    renderWithIntl(
      <JoinedProvider>
        <Mark slug="macro" />
        <Mark slug="elsewhere" />
        <Mark slug="defi" />
        <JoinedCount slugs={['macro', 'defi']} />
      </JoinedProvider>,
    )
    expect(screen.getByText('You haven’t joined any yet')).toHaveAttribute('aria-live', 'polite')
    await userEvent.click(screen.getByRole('button', { name: 'macro' }))
    await userEvent.click(screen.getByRole('button', { name: 'elsewhere' }))
    expect(screen.getByText('You joined 1 group')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'defi' }))
    expect(screen.getByText('You joined 2 groups')).toBeInTheDocument()
  })
})
