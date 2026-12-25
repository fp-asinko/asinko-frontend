// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  onboardingAnswersResponseSchema,
  onboardingQuestionSchema,
  signupPrefillSchema,
  suggestedCommunitySchema,
  suggestedUserSchema,
  userSchema,
} from '@/lib/api/contract'
import { DEMO_USER } from './demo-user'
import { PROFILES } from './fixtures/users'
import {
  mockOnboardingQuestions,
  mockSignupPrefill,
  mockUser,
  onboardingAnsweredAt,
  onboardingSuggestions,
  option,
  question,
  saveMockOnboardingAnswers,
} from './onboarding'
import { updateUser } from './profile-edit'

// Revision 3 of the onboarding (specs/onboarding T3-01): the questions, the answers, the prefill,
// the suggestions' new fields and the owner's User.
const answer = (q: number, o: number) => ({ questionId: question(q), optionId: option(o) })
const save = (answers: unknown[], userId: string = DEMO_USER.id, caller: string = DEMO_USER.id) =>
  saveMockOnboardingAnswers(userId, { answers }, caller)

describe('onboarding questions mock', () => {
  it('answers the questions in the asked language, with the contract shape', () => {
    const english = mockOnboardingQuestions('en')
    const spanish = mockOnboardingQuestions(undefined)
    expect(english.every((each) => onboardingQuestionSchema.safeParse(each).success)).toBe(true)
    expect(english[0]?.text).toBe('How long have you been investing?')
    expect(spanish[0]?.text).toBe('¿Cuánto llevas invirtiendo?')
    expect(english[2]?.showIf).toEqual({ questionId: question(1), optionIds: [option(1)] })
  })
})

describe('onboarding answers mock', () => {
  it('saves valid answers, answers their topics and marks when (P-074)', () => {
    const response = save([answer(1, 1), answer(2, 4), answer(3, 7)])
    expect(response.status).toBe(200)
    expect(onboardingAnswersResponseSchema.parse(response.body).suggestedTopics).toEqual([
      'crypto',
      'defi',
    ])
    expect(onboardingAnsweredAt(DEMO_USER.id)).not.toBeNull()
  })

  it.each([
    ['an option of another question', [answer(1, 4)], 0],
    ['a repeated question', [answer(2, 4), answer(2, 5)], 1],
    ['an unknown question', [{ questionId: 'nope', optionId: option(1) }], 0],
    ['a question hidden by showIf', [answer(1, 2), answer(3, 7)], 1],
  ])('refuses %s with its index', (_case, answers, index) => {
    const response = save(answers)
    expect(response.status).toBe(422)
    expect(response.body).toMatchObject({ error: { code: 'INVALID_ANSWER', index } })
  })

  it('refuses another account and a body without answers', () => {
    expect(save([], DEMO_USER.id, 'someone-else').status).toBe(403)
    expect(saveMockOnboardingAnswers(DEMO_USER.id, {}, DEMO_USER.id).status).toBe(422)
  })
})

describe('signup prefill mock', () => {
  it('suggests an alias for Google and nothing for email', () => {
    const google = mockSignupPrefill('new', 'new', 'new.trader@gmail.com')
    expect(signupPrefillSchema.parse(google.body)).toMatchObject({
      provider: 'GOOGLE',
      name: 'New Trader',
      usernameSuggestion: 'new_trader',
      identitySuggestion: 'ALIAS',
    })
    const email = mockSignupPrefill('other', 'other', 'other@asinko.dev')
    expect(signupPrefillSchema.parse(email.body)).toMatchObject({
      provider: 'EMAIL',
      identitySuggestion: null,
      isPublicSuggestion: null,
    })
    expect(mockSignupPrefill('a', 'b', null).status).toBe(403)
  })
})

describe('suggestions with the new fields', () => {
  it('brings topics, a teaser and the people fields', () => {
    const body = onboardingSuggestions({ interests: 'crypto', locale: 'en' }).body as {
      communities: unknown[]
      users: unknown[]
    }
    expect(body.communities.every((each) => suggestedCommunitySchema.safeParse(each).success)).toBe(
      true,
    )
    expect(body.users.every((each) => suggestedUserSchema.safeParse(each).success)).toBe(true)
    const first = suggestedCommunitySchema.parse(body.communities[0])
    expect(first.topics?.some((topic) => topic.slug === 'crypto')).toBe(true)
  })

  it('puts the saved answers’ groups first as MATCH when no interests are sent', () => {
    save([answer(1, 2), answer(2, 6)])
    const body = onboardingSuggestions({}).body as { communities: { reason?: string | null }[] }
    expect(body.communities[0]?.reason).toBe('MATCH')
  })
})

describe('the owner’s User mock', () => {
  it('gives the owner their saved name and interests, and nobody else', () => {
    const own = userSchema.parse(mockUser(DEMO_USER.id, DEMO_USER.id, 'en').body)
    expect(own.interests).not.toBeNull()
    const other = PROFILES.find((each) => each.isPublic && each.id !== DEMO_USER.id)!
    const theirs = userSchema.parse(mockUser(other.id, DEMO_USER.id, 'en').body)
    expect(theirs.interests).toBeNull()
    expect(theirs.savedDisplayName).toBeNull()
    expect(mockUser('missing', DEMO_USER.id, 'en').status).toBe(404)
  })

  it('keeps the name with ALIAS but sends displayName null, and goes private', () => {
    const before = PROFILES.find((each) => each.id === DEMO_USER.id)!
    const original = { ...before }
    const alias = updateUser(DEMO_USER.id, { identity: 'ALIAS', isPublic: false })
    expect(alias.body).toMatchObject({ identity: 'ALIAS', displayName: null, isPublic: false })
    expect((alias.body as { savedDisplayName: string | null }).savedDisplayName).toBe(
      original.displayName ?? null,
    )
    const real = updateUser(DEMO_USER.id, { identity: 'REAL', isPublic: true })
    expect(real.body).toMatchObject({ identity: 'REAL', displayName: original.displayName ?? null })
    expect(updateUser(DEMO_USER.id, { identity: 'BOTH' }).status).toBe(422)
  })
})
