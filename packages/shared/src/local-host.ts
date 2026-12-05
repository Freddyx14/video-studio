/**
 * On a person's own computer there are no accounts, so the address a request names is part of what keeps the
 * service theirs. A page on any website can point a name of its own at 127.0.0.1 (DNS rebinding) and the browser
 * then treats this service as part of that site: the page could read every answer. The browser still sends the name
 * it used in `Host`, so a request that names anything but this computer is refused.
 */
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/i;

/** True when a `Host` header names this computer. */
export function isLocalHost(host: string | null | undefined): boolean {
  return typeof host === 'string' && LOCAL_HOST.test(host);
}

/**
 * True when a request has no `Origin` (it is not from a web page: an agent, a command) or its `Origin` is a page
 * served from this computer. A page elsewhere, and a sandboxed frame (`null`), are not.
 */
export function isLocalOrigin(origin: string | null | undefined): boolean {
  if (origin === undefined || origin === null || origin === '') return true;
  try {
    const url = new URL(origin);
    return (url.protocol === 'http:' || url.protocol === 'https:') && isLocalHost(url.host);
  } catch {
    return false;
  }
}
