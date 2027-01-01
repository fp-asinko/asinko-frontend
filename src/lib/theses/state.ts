import type { ThesisTicketState } from './ticket.types'

/**
 * Where a thesis stands as the UI shows it (specs/thesis-resolution-vote RV-01): the backend's
 * state in lower case, except an `OPEN` one whose deadline has passed, which is `expired`, waiting
 * for its result, until the worker resolves it or marks it `EXPIRED` (P-054). The data does not
 * change; `now` is the server's render, so there is no hydration mismatch.
 */
export function presentedThesisState(
  state: string,
  deadline: string,
  now: number = Date.now(),
): ThesisTicketState {
  const lower = state.toLowerCase() as ThesisTicketState
  return lower === 'open' && Date.parse(deadline) < now ? 'expired' : lower
}
