import { Link } from '@/i18n/navigation'
import { useThesisTitle } from '@/hooks/use-thesis-title'
import type { ThesisBet } from '@/lib/theses/bet'
import { cn } from '@/lib/utils'

/**
 * A thesis's claim, after its ticket (specs/thesis-ticket TK-09): in a card, second, in gray and
 * two lines at most, yet still the card's title and the link to its page for the keyboard and
 * screen readers. On its page it is the h1, whole.
 *
 * Without a claim (P-042, specs/backend-answer-1125 BB-03) the ticket is the title: this one is
 * hidden from sight and says the bet in words, so the card keeps its name, its heading and its
 * link. The card shows the focus ring while that link has it (`data-card-title-hidden`, CardLink).
 */
export function ThesisClaim({
  claim,
  bet,
  titleId,
  heading = 'h2',
  href,
}: {
  claim: string | null
  /** What it bets: its title when there is no claim. */
  bet: ThesisBet
  /** The card's article is labelled by it. */
  titleId: string
  heading?: 'h1' | 'h2' | 'h3'
  /** Its page, when the card opens it. */
  href?: string
}) {
  const Title = heading
  const page = heading === 'h1'
  const hidden = claim === null
  const text = useThesisTitle(claim, bet)
  return (
    <Title
      id={titleId}
      className={cn(
        hidden
          ? 'sr-only'
          : [
              'mt-3',
              page ? 'type-post-title' : 'line-clamp-2 type-post-body text-muted-foreground',
            ],
      )}
    >
      {href ? (
        // A 24px target on the line (WCAG 2.5.8), as a post's title.
        <Link
          href={href}
          data-card-title-hidden={hidden || undefined}
          className="-mb-0.5 inline-block rounded-sm pb-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {text}
        </Link>
      ) : (
        text
      )}
    </Title>
  )
}
