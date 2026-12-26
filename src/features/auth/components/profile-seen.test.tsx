import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { ProfileSeen } from './profile-seen'

describe('ProfileSeen (specs/onboarding OB3-03, R3-12)', () => {
  it('shows your name and @username, public, with everything others see', () => {
    renderWithIntl(
      <ProfileSeen username="ana" displayName="Ana Paz" avatarUrl={null} isPrivate={false} />,
    )
    const card = screen.getByRole('figure', { name: 'How others see you' })
    expect(card).toHaveTextContent('Ana Paz')
    expect(card).toHaveTextContent('@ana')
    expect(card).toHaveTextContent('Public')
    expect(
      within(card)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Your name, photo and @username',
      'Your track record',
      'Your posts and comments',
      'Who you follow and your groups',
    ])
  })

  it('with an alias and private, only the @username, and the rest hidden', () => {
    renderWithIntl(<ProfileSeen username="ana" displayName={null} avatarUrl={null} isPrivate />)
    const card = screen.getByRole('figure', { name: 'How someone else sees you' })
    expect(card).not.toHaveTextContent('Ana Paz')
    expect(card).toHaveTextContent('Private')
    expect(card).toHaveTextContent('This profile is private. No one else can open it.')
    const items = within(card).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent(/^Your @username and photo$/)
    expect(items[1]).toHaveTextContent('Your track record (hidden)')
  })

  it('shows the chosen photo', () => {
    renderWithIntl(
      <ProfileSeen username="ana" displayName={null} avatarUrl="blob:x" isPrivate={false} />,
    )
    expect(screen.getByRole('figure').querySelector('img')).toHaveAttribute('src', 'blob:x')
  })
})
