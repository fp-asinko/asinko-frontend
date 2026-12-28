import { expect, test } from '@playwright/test'

// specs/versioning VR-09, VR-13: the file the app reads for its minimum version. It does not
// depend on the device: desktop only.
test.describe('app-config.json', () => {
  test.skip(({ isMobile }) => isMobile, 'Device-independent')

  test('is served outside the locale, as JSON, with a short cache', async ({ request }) => {
    const response = await request.get('/app-config.json', { maxRedirects: 0 })
    expect(response.status()).toBe(200)
    const headers = response.headers()
    expect(headers['content-type']).toContain('application/json')
    expect(headers['cache-control']).toBe('public, max-age=300, s-maxage=300')
    // The proxy (locale and CSP) does not run on it; the fixed headers do.
    expect(headers['content-security-policy']).toBeUndefined()
    expect(headers['x-content-type-options']).toBe('nosniff')

    const body = await response.json()
    expect(body.minVersion).toEqual({ ios: '1.0.0', android: '1.0.0' })
    expect(body.downloadUrl.ios).toMatch(/\/en$/)
    expect(body.downloadUrl.android).toMatch(/\/en$/)
  })
})
