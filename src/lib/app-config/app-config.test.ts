// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { buildAppConfig, MIN_VERSION, STORE_URL } from './app-config'
import { appConfigSchema } from './app-config.schema'

const SITE = 'https://asinko.example'

describe('buildAppConfig (specs/versioning)', () => {
  it('meets the app’s schema (VR-10)', () => {
    expect(appConfigSchema.safeParse(buildAppConfig(SITE)).success).toBe(true)
  })

  it('starts the minimum at 1.0.0, blocking no one (VR-11)', () => {
    expect(MIN_VERSION).toEqual({ ios: '1.0.0', android: '1.0.0' })
    expect(buildAppConfig(SITE).minVersion).toEqual({ ios: '1.0.0', android: '1.0.0' })
  })

  it('links to the web’s home while the app is in no store (VR-12)', () => {
    expect(STORE_URL).toEqual({ ios: null, android: null })
    expect(buildAppConfig(SITE).downloadUrl).toEqual({
      ios: 'https://asinko.example/en',
      android: 'https://asinko.example/en',
    })
  })

  it('takes a store’s link instead of the web’s once there is one (VR-12)', () => {
    const store = 'https://apps.apple.com/app/id000000000'
    expect(buildAppConfig(SITE, { ios: store, android: null }).downloadUrl).toEqual({
      ios: store,
      android: 'https://asinko.example/en',
    })
  })
})

describe('appConfigSchema, as the app reads it (VR-10)', () => {
  const valid = buildAppConfig(SITE)

  it.each(['1', '1.2', '1.2.3'])('accepts the version %s', (version) => {
    const config = { ...valid, minVersion: { ios: version, android: version } }
    expect(appConfigSchema.safeParse(config).success).toBe(true)
  })

  it.each(['v1.0.0', '1.0.0-beta', '1.0.0.0', ''])('rejects the version "%s"', (version) => {
    const config = { ...valid, minVersion: { ...valid.minVersion, ios: version } }
    expect(appConfigSchema.safeParse(config).success).toBe(false)
  })

  it('rejects a link that is not https', () => {
    const config = {
      ...valid,
      downloadUrl: { ...valid.downloadUrl, android: 'http://asinko.example/en' },
    }
    expect(appConfigSchema.safeParse(config).success).toBe(false)
  })
})
