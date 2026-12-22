// Web Push endpoint and key validation, mirrored by the push_subscriptions CHECK constraints.
// Only well-known browser push services are accepted (FCM, Apple, Mozilla autopush, Windows WNS),
// which prevents the reminder sender from being used to call arbitrary URLs.

const HOST_PATTERNS: readonly RegExp[] = [
  /^fcm\.googleapis\.com$/,
  /^([a-z0-9-]+\.)*web\.push\.apple\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
];

export function isAllowedPushEndpoint(endpoint: string): boolean {
  if (endpoint.length > 1000 || /\s/.test(endpoint)) return false;
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.port !== '' || url.username !== '' || url.password !== '') return false;
  if (url.pathname.length < 2) return false;
  return HOST_PATTERNS.some((p) => p.test(url.hostname));
}

/** P-256 public key: 65 bytes, base64url without padding = 87 chars. Auth secret: 16 bytes = 22 chars. */
export const isValidP256dh = (key: string): boolean => /^[A-Za-z0-9_-]{87}$/.test(key);
export const isValidAuthSecret = (key: string): boolean => /^[A-Za-z0-9_-]{22}$/.test(key);
