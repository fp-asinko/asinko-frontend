import type { ApiFailure } from '@/lib/api'

/**
 * A group's field the backend refused, with its message (P-048, backend 2026-11-25): a 422 with
 * `error.field`, when creating (specs/community-create) or editing it (specs/community-edit CE-06).
 */
const FIELD_ERRORS: Record<string, string> = {
  slug: 'createGroup.errors.slugFormat',
  name: 'createGroup.errors.nameLength',
  description: 'createGroup.errors.descriptionMax',
  rules: 'createGroup.errors.rulesMax',
  mainUrl: 'createGroup.errors.url',
}

/** The refused field and its message, for the form to say under it; null if it names none we know. */
export function groupFieldError(
  failure: ApiFailure,
): { error: string; fieldErrors: Record<string, string[]> } | null {
  const field = failure.kind === 'expected' ? failure.field : undefined
  const key = field ? FIELD_ERRORS[field] : undefined
  return field && key ? { error: key, fieldErrors: { [field]: [key] } } : null
}
