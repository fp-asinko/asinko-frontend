import { Skeleton } from '@/components/ui/skeleton'

/** The editor's outline: the community chip, the formats, the title, the body and the buttons. */
export function EditorSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <Skeleton className="h-9 w-44 rounded-full" />
      <Skeleton className="h-9 w-64 rounded-lg" />
      <Skeleton className="h-11 rounded-lg" />
      <Skeleton className="h-36 rounded-lg" />
      <div className="flex justify-end gap-2">
        <Skeleton className="h-9 w-20 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
    </div>
  )
}

/**
 * The poll editor's outline (specs/poll-create): the formats, the question, the description, two
 * options, the duration's pills and the buttons. Its own: the post's (title and a tall body) jumped
 * on arrival. The description's box is 154 px: its borders, the toolbar's row (8 + 32), the
 * textarea's 96 and its padding (4 + 12); its help line goes under it.
 */
export function PollEditorSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <Skeleton className="h-9 w-64 rounded-lg" />
      <Skeleton className="h-14 rounded-lg" />
      <div className="flex flex-col gap-1">
        <Skeleton className="h-38.5 rounded-2xl" />
        <Skeleton className="h-4 w-32 rounded" />
      </div>
      <Skeleton className="h-4 w-20 rounded" />
      <Skeleton className="h-11 rounded-lg" />
      <Skeleton className="h-11 rounded-lg" />
      <Skeleton className="h-11 w-36 rounded-full" />
      <div className="flex flex-wrap gap-2">
        {[0, 1, 2, 3, 4].map((each) => (
          <Skeleton key={each} className="h-8 w-16 rounded-full" />
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Skeleton className="h-9 w-20 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
    </div>
  )
}
