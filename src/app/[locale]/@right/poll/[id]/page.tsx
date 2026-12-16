// By its path: the column's index also brings "Recently viewed", which only the Home has (seo.md).
import { RightColumn } from '@/components/organisms/right-column/right-column'
// By their paths: the communities' index brings the pages' parts, the feed's its client parts.
import { PostAside } from '@/features/communities/components/post-aside'
import { PostMarkdown } from '@/features/feed/components/post-markdown'
import { getPoll } from '@/features/feed/lib/poll-api'

// The right column of a poll, as a post's (specs/poll-create § 5): where it was published. The
// page asks the same poll in this request: it comes once (React's cache).
export default async function PollRight({ params }: PageProps<'/[locale]/poll/[id]'>) {
  const { id } = await params
  const poll = await getPoll(id)
  const community = poll.ok ? poll.data.community : null
  return (
    <RightColumn>
      {community && (
        <PostAside community={community} markdown={(body) => <PostMarkdown>{body}</PostMarkdown>} />
      )}
    </RightColumn>
  )
}
