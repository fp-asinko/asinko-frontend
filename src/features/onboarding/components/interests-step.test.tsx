import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { InterestsStep } from './interests-step'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const NEXT = '/en/user/ana'
const TOPICS = {
  ok: true as const,
  data: [
    { slug: 'crypto', name: 'Cripto' },
    { slug: 'macro', name: 'Macro' },
    { slug: 'new-topic', name: 'Tema nuevo' },
  ],
}

function form() {
  return screen.getByRole('group', { name: 'Topics' }).closest('form')!
}

describe('InterestsStep', () => {
  it('shows a checkbox per topic, translated or with the backend name', () => {
    renderWithIntl(<InterestsStep topics={TOPICS} picked={[]} next={NEXT} />)
    expect(screen.getByRole('checkbox', { name: 'Crypto' })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Macro' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Tema nuevo' })).toBeInTheDocument()
  })

  it('sends the picked topics to step 2 with where it ends', async () => {
    renderWithIntl(<InterestsStep topics={TOPICS} picked={['macro']} next={NEXT} />)
    expect(screen.getByRole('checkbox', { name: 'Macro' })).toBeChecked()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Crypto' }))

    expect(form()).toHaveAttribute('method', 'get')
    expect(form()).toHaveAttribute('action', '/en/onboarding')
    const data = new FormData(form())
    expect(data.get('step')).toBe('groups')
    expect(data.get('next')).toBe(NEXT)
    expect(data.getAll('topics')).toEqual(['crypto', 'macro'])
  })

  it('waits for a topic before continuing, and says so', async () => {
    renderWithIntl(<InterestsStep topics={TOPICS} picked={[]} next={NEXT} />)
    const submit = vi.fn((event: SubmitEvent) => event.preventDefault())
    form().addEventListener('submit', submit)
    const button = screen.getByRole('button', { name: 'Continue' })
    expect(button).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(button)
    expect(submit).not.toHaveBeenCalled()
    expect(screen.getByText('Pick at least one topic to continue, or skip.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('checkbox', { name: 'Macro' }))
    expect(button).not.toHaveAttribute('aria-disabled')
    expect(screen.queryByText('Pick at least one topic to continue, or skip.')).toBeNull()
    await userEvent.click(button)
    expect(submit).toHaveBeenCalledOnce()
  })

  it('skips to step 2 without topics', () => {
    renderWithIntl(<InterestsStep topics={TOPICS} picked={['macro']} next={NEXT} />)
    const href = new URL(
      screen.getByRole('link', { name: 'Skip' }).getAttribute('href')!,
      'http://x',
    )
    expect(Object.fromEntries(href.searchParams)).toEqual({ step: 'groups', next: NEXT })
  })

  it('lets you continue when the topics fail to load', () => {
    renderWithIntl(<InterestsStep topics={{ ok: false }} picked={[]} next={NEXT} />)
    expect(screen.getByRole('status')).toHaveTextContent('We couldn’t load the topics')
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.getByRole('link', { name: 'Continue' })).toBeInTheDocument()
  })
})
