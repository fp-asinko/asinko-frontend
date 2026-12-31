// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { MARIA } from '../feed-items.fixture'
import { DELETED_AUTHOR, liveAuthor } from './authors'

describe('liveAuthor (specs/backend-answer-1230 BR-02)', () => {
  it('gives back an author whose account still exists', () => {
    expect(liveAuthor(MARIA)).toBe(MARIA)
  })

  it('gives null for a deleted account and for no author', () => {
    expect(liveAuthor(DELETED_AUTHOR)).toBeNull()
    expect(liveAuthor(null)).toBeNull()
    expect(liveAuthor(undefined)).toBeNull()
  })
})
