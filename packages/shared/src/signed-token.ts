import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * A short-lived, signed statement one service hands to another through the
 * browser (a link), for places a bearer header cannot reach, such as an iframe.
 */
export function signToken(payload: Record<string, unknown>, secret: string, lifetimeSeconds: number, now = Date.now()): string {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(now / 1000) + lifetimeSeconds })).toString('base64url');
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}

/** The payload, or null when the token is malformed, tampered with or expired. */
export function verifyToken<T extends Record<string, unknown>>(token: string | undefined, secret: string, now = Date.now()): (T & { exp: number }) | null {
  const [body, signature, extra] = (token ?? '').split('.');
  if (!body || !signature || extra !== undefined) return null;
  const expected = createHmac('sha256', secret).update(body).digest();
  const given = Buffer.from(signature, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T & { exp: number };
    return typeof payload.exp === 'number' && payload.exp * 1000 > now ? payload : null;
  } catch {
    return null;
  }
}
