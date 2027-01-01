import { onTestFinished } from 'vitest'

/**
 * Adds methods jsdom lacks (`share`, `sendBeacon`) to the real `navigator`, and takes them away
 * when the test ends. Not `vi.stubGlobal('navigator', { ...navigator })`: a copy loses Navigator's
 * getters (`userAgent`, `platform`), and Base UI, reading them when a test loads the dialog, threw
 * an unhandled rejection that failed the run at random.
 */
export function stubNavigator(methods: Record<string, unknown>): void {
  for (const [name, value] of Object.entries(methods)) {
    Object.defineProperty(navigator, name, { value, configurable: true, writable: true })
  }
  onTestFinished(() => {
    for (const name of Object.keys(methods)) {
      Reflect.deleteProperty(navigator, name)
    }
  })
}
