import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

/** The signed-in person, as the auth project's access token describes them. */
export interface TokenIdentity {
  /** Auth user id (the token's `sub`). The database keys every row by this. */
  userId: string;
  email: string | null;
  /** Seconds since the epoch at which the token stops being valid. */
  expiresAt: number;
  /** Set when the token was issued to an OAuth client (an MCP client) acting for the user. */
  clientId: string | null;
}

export type VerifyResult =
  | { t: 'ok'; identity: TokenIdentity }
  | { t: 'invalid'; reason: string };

export interface TokenVerifier {
  verify(token: string): Promise<VerifyResult>;
}

export interface TokenVerifierOptions {
  /** Base URL of the Supabase project that issues the tokens. */
  authUrl: string;
  /** Legacy HS256 shared secret. Leave unset to verify against the public JWKS. */
  jwtSecret?: string;
  /** Extra issuers to accept, for a project reachable under more than one host. */
  extraIssuers?: string[];
}

const trimSlash = (url: string) => url.replace(/\/+$/, '');

/**
 * Verifies Supabase access tokens locally: no network call per request, only an
 * occasional JWKS refresh that `jose` caches.
 */
export function createTokenVerifier(options: TokenVerifierOptions): TokenVerifier {
  const issuer = `${trimSlash(options.authUrl)}/auth/v1`;
  const issuers = [issuer, ...(options.extraIssuers ?? [])];

  const secret = options.jwtSecret ? new TextEncoder().encode(options.jwtSecret) : null;
  let jwks: JWTVerifyGetKey | null = null;
  const remoteKeys = () => (jwks ??= createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`)));

  return {
    async verify(token) {
      try {
        const checks = { issuer: issuers, audience: 'authenticated' };
        const { payload } = secret
          ? await jwtVerify(token, secret, { ...checks, algorithms: ['HS256'] })
          : await jwtVerify(token, remoteKeys(), { ...checks, algorithms: ['RS256', 'ES256'] });

        if (!payload.sub) return { t: 'invalid', reason: 'token has no subject' };
        if (payload.is_anonymous === true) {
          return { t: 'invalid', reason: 'anonymous sessions are not accepted' };
        }
        return {
          t: 'ok',
          identity: {
            userId: payload.sub,
            email: typeof payload.email === 'string' && payload.email ? payload.email : null,
            expiresAt: payload.exp ?? 0,
            clientId: typeof payload.client_id === 'string' && payload.client_id ? payload.client_id : null,
          },
        };
      } catch (error) {
        return { t: 'invalid', reason: error instanceof Error ? error.message : 'unreadable token' };
      }
    },
  };
}

/** Pulls the token out of an `Authorization: Bearer …` header. */
export function bearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match?.[1] ?? null;
}
