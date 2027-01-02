/**
 * A legal page's header (specs/legal-pages-polish LP-03, LP-04): the document's title, the page's
 * only h1, and its effective date small and gray under it, both in English as the text.
 */
export function LegalHeader({ title, dateLine }: { title: string; dateLine: string }) {
  return (
    <header className="border-b pb-4">
      <h1 className="type-page-title">{title}</h1>
      <p className="mt-1 type-meta text-muted-foreground">{dateLine}</p>
    </header>
  )
}
