import { describe, expect, it } from 'vitest'
import {
  envSchema,
  FRONT_KEY_REQUIRED_ERROR,
  MOCKS_IN_PRODUCTION_ERROR,
  RESEND_REQUIRED_ERROR,
  SUPABASE_REQUIRED_ERROR,
} from './env-schema'

const validPreview = {
  APP_ENV: 'preview',
  API_BASE_URL: 'https://api.example.com',
  API_MOCKS: 'true',
  NEXT_PUBLIC_SITE_URL: 'https://preview.example.com',
}

// Fake values only.
const validProduction = {
  ...validPreview,
  APP_ENV: 'production',
  API_MOCKS: 'false',
  SUPABASE_URL: 'https://project.supabase.co',
  SUPABASE_ANON_KEY: 'public-anon-key',
  // A placeholder of the minimum length, never a real key.
  API_FRONT_KEY: 'x'.repeat(32),
  RESEND_API_KEY: 'placeholder-resend-key',
}

function issuesOf(input: Record<string, unknown>) {
  const result = envSchema.safeParse(input)
  return result.success ? [] : result.error.issues
}

describe('envSchema', () => {
  it('accepts a valid preview config with mocks', () => {
    const result = envSchema.safeParse(validPreview)
    expect(result.success).toBe(true)
    expect(result.data?.API_MOCKS).toBe('all')
  })

  it('takes the legal pages’ publication date only as YYYY-MM-DD (specs/launch-0104 LA-06)', () => {
    expect(envSchema.safeParse({ ...validPreview, LEGAL_PUBLISHED_ON: '2027-01-04' }).success).toBe(
      true,
    )
    expect(issuesOf({ ...validPreview, LEGAL_PUBLISHED_ON: '04/01/2027' })).toHaveLength(1)
    expect(issuesOf({ ...validPreview, LEGAL_PUBLISHED_ON: '2027-13-40' })).toHaveLength(1)
  })

  it('shows Google unless it is turned off (specs/launch-0104 LA-50)', () => {
    expect(envSchema.parse(validPreview).NEXT_PUBLIC_GOOGLE_LOGIN).toBe('on')
    expect(
      envSchema.parse({ ...validPreview, NEXT_PUBLIC_GOOGLE_LOGIN: 'off' })
        .NEXT_PUBLIC_GOOGLE_LOGIN,
    ).toBe('off')
    expect(issuesOf({ ...validPreview, NEXT_PUBLIC_GOOGLE_LOGIN: 'no' })).toHaveLength(1)
  })

  it('defaults API_MOCKS to false', () => {
    const { API_MOCKS: _omitted, ...withoutMocks } = validPreview
    expect(envSchema.parse(withoutMocks).API_MOCKS).toBe('off')
  })

  it('rejects a missing API_BASE_URL', () => {
    const { API_BASE_URL: _omitted, ...withoutApi } = validPreview
    expect(issuesOf(withoutApi).map((issue) => issue.path[0])).toContain('API_BASE_URL')
  })

  it('rejects an invalid URL', () => {
    const paths = issuesOf({ ...validPreview, API_BASE_URL: 'not-a-url' }).map((i) => i.path[0])
    expect(paths).toContain('API_BASE_URL')
  })

  it('rejects an unknown APP_ENV', () => {
    const paths = issuesOf({ ...validPreview, APP_ENV: 'staging' }).map((i) => i.path[0])
    expect(paths).toContain('APP_ENV')
  })

  it('rejects mocks in production (F-30)', () => {
    const issues = issuesOf({ ...validPreview, APP_ENV: 'production', API_MOCKS: 'true' })
    expect(issues.map((issue) => issue.message)).toContain(MOCKS_IN_PRODUCTION_ERROR)
  })

  it('reads missing as mocking only the routes the backend lacks', () => {
    expect(envSchema.parse({ ...validPreview, API_MOCKS: 'missing' }).API_MOCKS).toBe('missing')
  })

  it('rejects partial mocks in production too', () => {
    const issues = issuesOf({ ...validPreview, APP_ENV: 'production', API_MOCKS: 'missing' })
    expect(issues.map((issue) => issue.message)).toContain(MOCKS_IN_PRODUCTION_ERROR)
  })

  it('waits 10 s for the API by default and accepts a longer timeout for development', () => {
    expect(envSchema.parse(validPreview).API_TIMEOUT_MS).toBe(10_000)
    expect(envSchema.parse({ ...validPreview, API_TIMEOUT_MS: '30000' }).API_TIMEOUT_MS).toBe(
      30_000,
    )
    expect(envSchema.safeParse({ ...validPreview, API_TIMEOUT_MS: '500' }).success).toBe(false)
  })

  it('accepts production without mocks, with Supabase', () => {
    const result = envSchema.safeParse({ ...validProduction })
    expect(result.success).toBe(true)
  })

  it('rejects production without Supabase (specs/auth AU-20)', () => {
    const { SUPABASE_ANON_KEY: _key, ...withoutKey } = validProduction
    expect(issuesOf(withoutKey).map((issue) => issue.message)).toContain(SUPABASE_REQUIRED_ERROR)
    // Outside production it stays optional: development without Supabase, the CI with mocks.
    expect(envSchema.safeParse(validPreview).success).toBe(true)
  })

  it('rejects production without the front key, and a short key anywhere (specs/rate-limit-ip RL-05)', () => {
    const { API_FRONT_KEY: _key, ...withoutKey } = validProduction
    expect(issuesOf(withoutKey).map((issue) => issue.message)).toContain(FRONT_KEY_REQUIRED_ERROR)
    // Outside production it stays optional: the CI builds with mocks and no secret.
    expect(envSchema.safeParse(validPreview).success).toBe(true)
    expect(envSchema.safeParse({ ...validPreview, API_FRONT_KEY: 'x'.repeat(31) }).success).toBe(
      false,
    )
  })

  it('rejects production without the Resend key, optional elsewhere (specs/beta BT-21)', () => {
    const { RESEND_API_KEY: _key, ...withoutKey } = validProduction
    expect(issuesOf(withoutKey).map((issue) => issue.message)).toContain(RESEND_REQUIRED_ERROR)
    expect(envSchema.safeParse(validPreview).success).toBe(true)
  })

  it('sends the bug reports from dev@asinko.com by default (specs/beta Q3)', () => {
    expect(envSchema.parse(validPreview).BUG_REPORT_FROM).toBe('Asinko beta <dev@asinko.com>')
  })
})
