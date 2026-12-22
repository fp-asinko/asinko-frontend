/**
 * Eight characters no other test gets: two tests of one project can start in the same millisecond
 * (fullyParallel), and a group's name became the same handle ("Already taken"). The time's last five
 * and three at random: a handle has room for 30.
 */
export function uniqueSuffix() {
  return `${Date.now().toString(36).slice(-5)}${Math.random().toString(36).slice(2, 5)}`
}
