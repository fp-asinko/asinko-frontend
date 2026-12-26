// The quiz's error keys (messages/*.json, namespace `quiz`): what the person sees when saving or
// starting again fails. A 422 INVALID_ANSWER says the same as a network error (design § 6).
export const SAVE_FAILED_KEY = 'quiz.errors.save'
export const RESTART_FAILED_KEY = 'quiz.errors.restart'
/** No session, or it expired (401): the UI opens the account modal. */
export const UNAUTHENTICATED_KEY = 'api.errors.UNAUTHENTICATED'
