// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  interestSchema,
  interestsSchema,
  suggestedCommunitySchema,
  suggestedUserSchema,
  userSchema,
} from '@/lib/api/contract'
import { DEMO_USER } from './demo-user'
import { PROFILES } from './fixtures/users'
import { mockInterests, onboardingSuggestions } from './onboarding'
import { updateUser } from './profile-edit'

// The onboarding's mocks (specs/onboarding, task 1): the topics, the suggestions for them and the
// onboarding's mark on the user.
type Suggestions = { communities: { slug: string }[]; users: { username: string }[] }
const suggest = (query: Record<string, string>) => {
  const response = onboardingSuggestions(query)
  return { status: response.status, body: response.body as Suggestions }
}

describe('onboarding mocks', () => {
  it('lists the backend topics with the contract shape', () => {
    const topics = mockInterests(undefined)
    expect(interestsSchema.safeParse({ items: topics }).success).toBe(true)
    expect(topics.every((each) => interestSchema.safeParse(each).success)).toBe(true)
    expect(topics).toHaveLength(13)
  })

  it('names the topics in the language asked, alphabetical in it (P-065)', () => {
    const named = (locale?: string) => mockInterests(locale).map((each) => each.name)
    expect(named('en').slice(0, 2)).toEqual(['Artificial intelligence', 'Commodities'])
    expect(named('pt').slice(0, 2)).toEqual(['Ações', 'Ações meme'])
    expect(named('es')[0]).toBe('Acciones')
    // Without a locale, or with one the backend does not know, in Spanish.
    expect(named()).toEqual(named('es'))
    expect(named('fr')).toEqual(named('es'))
    // The slug does not change with the language.
    expect(mockInterests('pt').find((each) => each.name === 'Cripto')?.slug).toBe('crypto')
  })

  it('suggests only the communities of the topics picked', () => {
    const { body } = suggest({ interests: 'macro', users: '0' })
    expect(body.communities.map((each) => each.slug)).toEqual(['macro'])
  })

  it('suggests the most popular communities without topics, never a joined one', () => {
    const { body } = suggest({ communities: '30', users: '0' })
    const slugs = body.communities.map((each) => each.slug)
    expect(slugs).toContain('macro')
    expect(slugs).not.toContain('btc') // the demo viewer is a member
    expect(body.communities.every((each) => suggestedCommunitySchema.safeParse(each).success)).toBe(
      true,
    )
  })

  it('suggests people the viewer does not follow, with the contract shape', () => {
    const { body } = suggest({ users: '8' })
    expect(body.users.length).toBeGreaterThan(0)
    expect(body.users.length).toBeLessThanOrEqual(8)
    expect(body.users.every((each) => suggestedUserSchema.safeParse(each).success)).toBe(true)
    const followed = PROFILES.filter((each) => each.isFollowedByViewer).map((each) => each.username)
    expect(body.users.map((each) => each.username)).not.toContain(DEMO_USER.username)
    expect(body.users.some((each) => followed.includes(each.username))).toBe(false)
  })

  it('brings no people with users=0 and rejects limits out of range', () => {
    expect(suggest({ users: '0' }).body.users).toEqual([])
    expect(suggest({ communities: '31' }).status).toBe(422)
    expect(suggest({ users: '21' }).status).toBe(422)
  })

  it('marks the onboarding once and clears it with false', () => {
    const marked = updateUser(DEMO_USER.id, { onboardingCompleted: true })
    const at = (marked.body as { onboardingCompletedAt: string }).onboardingCompletedAt
    expect(userSchema.safeParse(marked.body).success).toBe(true)
    expect(at).not.toBeNull()
    const again = updateUser(DEMO_USER.id, { onboardingCompleted: true })
    expect((again.body as { onboardingCompletedAt: string }).onboardingCompletedAt).toBe(at)
    const cleared = updateUser(DEMO_USER.id, { onboardingCompleted: false })
    expect((cleared.body as { onboardingCompletedAt: null }).onboardingCompletedAt).toBeNull()
    expect(updateUser(DEMO_USER.id, { onboardingCompleted: 'yes' }).status).toBe(422)
  })
})
