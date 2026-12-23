/**
 * Eight characters no other test gets: two tests of one project can start in the same millisecond
 * (fullyParallel), and a group's name became the same handle ("Already taken"). The time's last five
 * and three at random: a handle has room for 30.
 */
export function uniqueSuffix() {
  return `${Date.now().toString(36).slice(-5)}${Math.random().toString(36).slice(2, 5)}`
}

/**
 * The handle the form makes from a test group's name (specs/backend-answer-1223 Q2): its words in
 * CamelCase. "E2E Group mobile 1a2b3c4d" → "E2EGroupMobile1a2b3c4d". The names start with a word.
 */
export function groupHandle(name: string) {
  return name
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
}
