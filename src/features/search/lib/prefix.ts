/** What a prefix narrows the preview to (specs/search SR-09): the backend's `type`. */
export type PreviewScope = 'asset' | 'community' | 'user'

const PREFIXES: Record<string, PreviewScope> = { $: 'asset', '#': 'community', '@': 'user' }

/**
 * "$aapl" is { scope: 'asset', q: 'aapl' }: the prefix narrows the preview and leaves `q`, since
 * the backend does not read it. Without a prefix, scope is null. Pure: the panel uses it too.
 */
export function parsePrefix(text: string): { scope: PreviewScope | null; q: string } {
  const value = text.trim()
  const scope = PREFIXES[value.charAt(0)] ?? null
  return { scope, q: (scope ? value.slice(1) : value).trim() }
}
