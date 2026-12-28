import type { AppConfig } from './app-config.schema'

// What /app-config.json says to the app (specs/versioning VR-09 to VR-14). Raising the minimum or
// adding a store's link is a PR that edits this file (conventions.md § Versiones).

type ByPlatform<T> = { ios: T; android: T }

/** The lowest version of the app still allowed (VR-11): below it, the app asks to update. */
export const MIN_VERSION: ByPlatform<string> = { ios: '1.0.0', android: '1.0.0' }

/** The stores' links, once the app is in them (VR-12). Until then, null: the web's home. */
export const STORE_URL: ByPlatform<string | null> = { ios: null, android: null }

/** The file, with the links of `siteUrl` (each environment its own) where there is no store yet. */
export function buildAppConfig(siteUrl: string, stores = STORE_URL): AppConfig {
  // The home in the default language: the root redirects there, one hop fewer from the app.
  const home = new URL('/en', siteUrl).toString()
  return {
    minVersion: { ...MIN_VERSION },
    downloadUrl: { ios: stores.ios ?? home, android: stores.android ?? home },
  }
}
