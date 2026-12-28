import { env } from '@/env'
import { buildAppConfig } from '@/lib/app-config/app-config'

// The app's minimum version (specs/versioning VR-09, VR-13; asinko-mobile D-8), at
// /app-config.json: outside the locale, since the proxy skips paths with a dot. Five minutes of
// cache in the browser and the CDN, so a raised minimum reaches the app soon.
export function GET() {
  return Response.json(buildAppConfig(env.NEXT_PUBLIC_SITE_URL), {
    headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' },
  })
}
