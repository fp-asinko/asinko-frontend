import { describe, expect, it } from 'vitest'
import type { QuizQuestion } from '../quiz.types'
import {
  compareDimensions,
  initialScreen,
  nextIndex,
  quizSections,
  resumeIndex,
} from './quiz-progress'

const questions: QuizQuestion[] = ['a', 'b', 'c', 'd'].map((id) => ({
  id,
  dimension: 'risk',
  text: id,
  options: [],
}))

describe('quiz progress helpers', () => {
  it('starts on the cover, a question or the result (QZ-04)', () => {
    expect(initialScreen({ answered: 0, result: null })).toBe('cover')
    expect(initialScreen({ answered: 3, result: null })).toBe('question')
    expect(initialScreen({ answered: 4, result: {} as never })).toBe('result')
  })

  it('resumes on the first question without an answer', () => {
    expect(resumeIndex(questions, {})).toBe(0)
    expect(resumeIndex(questions, { a: '1', b: '1', d: '1' })).toBe(2)
    expect(resumeIndex(questions, { a: '1', b: '1', c: '1', d: '1' })).toBe(3)
    expect(resumeIndex([], {})).toBe(0)
  })

  it('goes to the next question without an answer, then from the start (QZ-06)', () => {
    expect(nextIndex(questions, { a: '1' }, 0)).toBe(1)
    // Back to "a" and changed it: on to the first one still open.
    expect(nextIndex(questions, { a: '1', b: '1' }, 0)).toBe(2)
    expect(nextIndex(questions, { b: '1', c: '1', d: '1' }, 3)).toBe(0)
    expect(nextIndex(questions, { a: '1', b: '1', c: '1', d: '1' }, 3)).toBeNull()
  })

  it('compares the dimensions in the content order, skipping a missing one (QZ-11)', () => {
    const dimensions = ['risk', 'horizon', 'style'].map((slug) => ({
      slug,
      name: slug.toUpperCase(),
      leftLabel: 'L',
      rightLabel: 'R',
    }))
    expect(
      compareDimensions(dimensions, {
        you: { style: 10, risk: 70, horizon: 50 },
        investorProfile: { risk: 80, style: 30 },
      }),
    ).toEqual([
      { slug: 'risk', name: 'RISK', leftLabel: 'L', rightLabel: 'R', you: 70, investor: 80 },
      { slug: 'style', name: 'STYLE', leftLabel: 'L', rightLabel: 'R', you: 10, investor: 30 },
    ])
  })

  it('splits the bar in the runs of each dimension, with their names (QZ-05)', () => {
    const asked: QuizQuestion[] = ['risk', 'risk', 'horizon', 'horizon', 'horizon', 'risk'].map(
      (dimension, i) => ({ id: `q${i}`, dimension, text: '', options: [] }),
    )
    const dimensions = [
      { slug: 'risk', name: 'Risk', leftLabel: '', rightLabel: '' },
      { slug: 'horizon', name: 'Horizon', leftLabel: '', rightLabel: '' },
    ]
    expect(quizSections(asked, dimensions, { q0: 'a', q1: 'a', q2: 'a' }, 3)).toEqual([
      { slug: 'risk', name: 'Risk', size: 2, answered: 2, current: false },
      { slug: 'horizon', name: 'Horizon', size: 3, answered: 1, current: true },
      // Back later: a section of its own.
      { slug: 'risk', name: 'Risk', size: 1, answered: 0, current: false },
    ])
    // A dimension the content does not name: no name, still its segment.
    expect(quizSections(asked.slice(0, 1), [], {}, 0)).toEqual([
      { slug: 'risk', name: '', size: 1, answered: 0, current: true },
    ])
    expect(quizSections([], dimensions, {}, 0)).toEqual([])
  })
})
