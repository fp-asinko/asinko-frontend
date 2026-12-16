/**
 * A poll said in a line: its options, "Yes · No · It depends" (specs/poll-create PL-20), for its
 * page's description and its share image. Cut at `max` characters on a whole option when it can,
 * with an ellipsis: never half a word.
 */
export function pollSummary(options: readonly { label: string }[], max: number): string {
  const labels = options.map((option) => option.label.trim()).filter(Boolean)
  const whole = labels.join(' · ')
  if (whole.length <= max) return whole
  let kept = ''
  for (const label of labels) {
    const next = kept ? `${kept} · ${label}` : label
    if (next.length + 2 > max) break
    kept = next
  }
  if (kept) return `${kept} · …`
  // The first option alone is too long: cut it on a word.
  const cut = whole.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > 0 ? cut.slice(0, space) : cut).trimEnd()}…`
}
