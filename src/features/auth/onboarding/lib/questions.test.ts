// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { OnboardingQuestion } from '../onboarding.types'
import { answerQuestion, keepVisibleAnswers, visibleQuestions } from './questions'

const options = (...ids: string[]) => ids.map((id) => ({ id, text: id }))
const QUESTIONS: OnboardingQuestion[] = [
  { id: 'experience', text: 'How long?', showIf: null, options: options('beginner', 'pro') },
  { id: 'interest', text: 'What?', showIf: null, options: options('crypto', 'stocks') },
  {
    id: 'goal',
    text: 'First?',
    showIf: { questionId: 'experience', optionIds: ['beginner'] },
    options: options('learn', 'first'),
  },
  {
    id: 'pace',
    text: 'Pace?',
    showIf: { questionId: 'goal', optionIds: ['first'] },
    options: options('slow', 'fast'),
  },
]
const ids = (questions: OnboardingQuestion[]) => questions.map((question) => question.id)

describe('visibleQuestions (OB3-05)', () => {
  it('hides a conditional question until its condition holds', () => {
    expect(ids(visibleQuestions(QUESTIONS, {}))).toEqual(['experience', 'interest'])
    expect(ids(visibleQuestions(QUESTIONS, { experience: 'pro' }))).toEqual([
      'experience',
      'interest',
    ])
    expect(ids(visibleQuestions(QUESTIONS, { experience: 'beginner' }))).toEqual([
      'experience',
      'interest',
      'goal',
    ])
  })

  it('follows a chain, and hides one whose condition question is hidden', () => {
    const chain = { experience: 'beginner', goal: 'first' }
    expect(ids(visibleQuestions(QUESTIONS, chain))).toContain('pace')
    expect(ids(visibleQuestions(QUESTIONS, { ...chain, experience: 'pro' }))).not.toContain('pace')
  })

  it('hides one that depends on a later question', () => {
    const backwards: OnboardingQuestion[] = [
      { ...QUESTIONS[2]!, showIf: { questionId: 'experience', optionIds: ['beginner'] } },
      QUESTIONS[0]!,
    ]
    expect(ids(visibleQuestions(backwards, { experience: 'beginner' }))).toEqual(['experience'])
  })
})

describe('answering', () => {
  it('drops the answers a change hides, down the chain', () => {
    const answers = { experience: 'beginner', interest: 'crypto', goal: 'first', pace: 'fast' }
    expect(answerQuestion(QUESTIONS, answers, 'experience', 'pro')).toEqual({
      experience: 'pro',
      interest: 'crypto',
    })
  })

  it('keeps the visible answers as they are', () => {
    const answers = { experience: 'beginner', goal: 'learn' }
    expect(keepVisibleAnswers(QUESTIONS, answers)).toEqual(answers)
    expect(answerQuestion(QUESTIONS, {}, 'interest', 'stocks')).toEqual({ interest: 'stocks' })
  })
})
