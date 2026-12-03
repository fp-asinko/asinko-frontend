import { answerUnread } from '@/features/notifications/lib/answer-unread'

// The bells' number, asked by the browser as it moves around (specs/notifications-center § 3).
export function GET() {
  return answerUnread()
}
