import { z } from 'zod'

// A copy of the app's schema (asinko-mobile, src/lib/updates/min-version.ts; its specs/foundation
// D-8). The repos share no package: when the app changes it, this copy changes with it
// (specs/versioning § 3). A file the app would reject breaks this repo's tests first.

const versionSchema = z.string().regex(/^\d+(\.\d+){0,2}$/)
const httpsUrl = z.url({ protocol: /^https$/ })

export const appConfigSchema = z.object({
  minVersion: z.object({ ios: versionSchema, android: versionSchema }),
  downloadUrl: z.object({ ios: httpsUrl, android: httpsUrl }),
})

export type AppConfig = z.infer<typeof appConfigSchema>
