// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { ApiFailure } from '@/lib/api'
import { groupFieldError } from './group-field-errors'

const failure = (field?: string): ApiFailure => ({
  ok: false,
  kind: 'expected',
  code: 'VALIDATION_ERROR',
  errorKey: 'api.errors.INVALID',
  endpoint: 'POST /api/v1/communities',
  ...(field ? { field } : {}),
})

describe('groupFieldError (P-048)', () => {
  it('puts each field the backend names under itself, with its message', () => {
    expect(groupFieldError(failure('slug'))).toEqual({
      error: 'createGroup.errors.slugFormat',
      fieldErrors: { slug: ['createGroup.errors.slugFormat'] },
    })
    expect(groupFieldError(failure('mainUrl'))?.fieldErrors).toEqual({
      mainUrl: ['createGroup.errors.url'],
    })
  })

  it('is null without a field, with one it does not know, or for an unexpected failure', () => {
    expect(groupFieldError(failure())).toBeNull()
    expect(groupFieldError(failure('color'))).toBeNull()
    expect(
      groupFieldError({
        ok: false,
        kind: 'unexpected',
        code: 'HTTP',
        errorKey: 'api.errors.UNAVAILABLE',
        endpoint: 'POST /api/v1/communities',
      }),
    ).toBeNull()
  })
})
