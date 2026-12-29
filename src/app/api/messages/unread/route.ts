import { answerMessagesUnread } from '@/features/messages/lib/answer-messages-unread'

// The messages icon's number, asked by the browser every few seconds (specs/direct-messages § 4).
export function GET() {
  return answerMessagesUnread()
}
