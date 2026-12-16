import type { Metadata } from 'next'
import { PageColumns } from '@/components/organisms/app-shell'
// By its path, not the feature's index: the index also brings the feeds' client parts (seo.md).
import {
  PollDetail,
  pollMetadata,
  resolvePollRoute,
} from '@/features/feed/components/poll-route-page'

// A poll's page: /poll/{id} in every locale, as a thesis's (specs/poll-create PL-17). Outside
// (main) and without loading.tsx, as /post: a real 404 (PL-19).
export async function generateMetadata({
  params,
}: PageProps<'/[locale]/poll/[id]'>): Promise<Metadata> {
  const { locale, id } = await params
  return pollMetadata(id, locale)
}

export default async function PollPage({ params, searchParams }: PageProps<'/[locale]/poll/[id]'>) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const poll = await resolvePollRoute(id)
  return (
    <PageColumns>
      <PollDetail poll={poll} searchParams={query} />
    </PageColumns>
  )
}
