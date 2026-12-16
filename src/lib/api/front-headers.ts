// The headers that tell the backend a request comes from this front, and for whom (P-063,
// specs/rate-limit-ip § 3). Pure.

export const FRONT_KEY_HEADER = 'X-Asinko-Front-Key'
export const CLIENT_IP_HEADER = 'X-Asinko-Client-IP'

/**
 * Nothing without the key (RL-02): the backend would ignore the IP, and a personal datum need not
 * travel. With it, the key, and the IP when there is one.
 */
export function frontHeaders(
  key: string | undefined,
  ip: string | undefined,
): Record<string, string> {
  if (!key) return {}
  return ip ? { [FRONT_KEY_HEADER]: key, [CLIENT_IP_HEADER]: ip } : { [FRONT_KEY_HEADER]: key }
}
