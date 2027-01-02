import 'server-only'
import type { ComponentProps } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link } from '@/i18n/navigation'
import { sectionId } from '../lib/legal-sections'

/**
 * The legal texts' Markdown (specs/launch-0104 LA-08, design.md § 1.3). Rendered on the server
 * only, as the posts' (security.md § 1): no raw HTML (skipHtml), a whitelist of elements, and
 * links only to this site's pages, mailto: and http(s). The texts are ours, but come as files.
 * GFM for the tables of the privacy and cookie policies, and to link a bare email address.
 */
const ALLOWED = [
  'h1',
  'h2',
  'h3',
  'p',
  'ul',
  'ol',
  'li',
  'strong',
  'em',
  'a',
  'blockquote',
  'hr',
  'br',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
]

/** A path of this site, as the mentions are (`/privacy`): never `//`, which leaves it. */
const isInternal = (href: string) => href.startsWith('/') && !href.startsWith('//')

export function legalUrlTransform(url: string): string {
  if (isInternal(url)) return url
  try {
    const { protocol } = new URL(url)
    return ['https:', 'http:', 'mailto:'].includes(protocol) ? url : ''
  } catch {
    return ''
  }
}

const LINK = 'font-semibold underline underline-offset-2'

function Anchor({ href, children }: ComponentProps<'a'>) {
  // A dropped scheme arrives as an empty href: plain text.
  if (!href) return <>{children}</>
  if (isInternal(href)) {
    // The localized Link adds the URL's language (LA-04).
    return (
      <Link href={href} className={LINK}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} rel="noopener noreferrer" className={LINK}>
      {children}
    </a>
  )
}

type HastNode = { type: string; value?: string; children?: HastNode[] }

/** A heading's text as written, for its id: the same the index reads from the Markdown. */
const textOf = (node: HastNode | undefined): string =>
  node?.type === 'text' ? (node.value ?? '') : (node?.children ?? []).map(textOf).join('')

const components: Components = {
  a: Anchor,
  h1: ({ children }) => <h1 className="type-page-title">{children}</h1>,
  // Each section its anchor, from its title (specs/legal-pages-polish LP-09).
  h2: ({ node, children }) => (
    <h2 id={sectionId(textOf(node))} className="mt-4 scroll-mt-4 type-post-title">
      {children}
    </h2>
  ),
  h3: ({ children }) => <h3 className="mt-2 font-semibold">{children}</h3>,
  ul: ({ children }) => <ul className="list-disc pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-5">{children}</ol>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-border-strong pl-3 text-muted-foreground">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="border-border" />,
  // Three columns fit 360px with their words wrapped: no scroll, so nothing to reach with the
  // keyboard. A word too long still scrolls the table, never the page.
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse type-small break-words">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th
      scope="col"
      className="border-b border-border-strong py-2 pr-3 text-left align-bottom font-semibold"
    >
      {children}
    </th>
  ),
  td: ({ children }) => <td className="border-b border-border py-2 pr-3 align-top">{children}</td>,
}

export function LegalMarkdown({ children }: { children: string }) {
  return (
    <div className="flex max-w-prose flex-col gap-3 type-post-body leading-relaxed">
      <Markdown
        remarkPlugins={[remarkGfm]}
        allowedElements={ALLOWED}
        unwrapDisallowed
        skipHtml
        urlTransform={legalUrlTransform}
        components={components}
      >
        {children}
      </Markdown>
    </div>
  )
}
