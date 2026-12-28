// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { GET } from './route'

vi.mock('@/env', () => ({ env: { NEXT_PUBLIC_SITE_URL: 'https://asinko.example' } }))

describe('/app-config.json (specs/versioning VR-09, VR-13)', () => {
  it('answers the app’s file with this environment’s links', async () => {
    const response = GET()
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(await response.json()).toEqual({
      minVersion: { ios: '1.0.0', android: '1.0.0' },
      downloadUrl: { ios: 'https://asinko.example/en', android: 'https://asinko.example/en' },
    })
  })

  it('keeps it five minutes in the browser and the CDN', () => {
    expect(GET().headers.get('cache-control')).toBe('public, max-age=300, s-maxage=300')
  })
})
