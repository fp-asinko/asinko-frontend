/**
 * The legal pages, in the order of the footer (specs/launch-0104 LA-12): their paths, without the
 * locale (the localized Link adds it). The same list as the legal feature's, which the
 * organisms cannot import (structure.md).
 */
export const LEGAL_LINKS = ['terms', 'privacy', 'rules', 'cookies', 'risk'] as const

export type LegalLink = (typeof LEGAL_LINKS)[number]
