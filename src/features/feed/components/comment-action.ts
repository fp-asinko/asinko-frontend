/**
 * A text action of a comment's row, as Reddit's: 32px, 12px semibold, no background until
 * hovered. In a module of its own, without 'use client': a value from a client module does not
 * reach a Server Component (comment-tree.tsx) as itself.
 */
export const COMMENT_ACTION =
  'inline-flex h-8 tap items-center gap-1.5 rounded-full px-2 type-meta font-semibold text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4'
