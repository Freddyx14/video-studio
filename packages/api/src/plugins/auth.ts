import { bearerToken, type TokenVerifier } from '@contentskills/shared';
import type { FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { ClientError, unauthorized } from '../lib/errors';
import { API_KEY_PREFIX, type ApiKeyService } from '../services/api-key.service';

/** Who is calling, and how they proved it. */
export interface AuthUser {
  userId: string;
  email: string | null;
  /**
   * `session`: the person, signed in to the web app.
   * `oauth`: an OAuth client (such as an MCP client) the person authorised.
   * `api_key`: one of the person's API keys.
   */
  via: 'session' | 'oauth' | 'api_key';
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest) => Promise<void>;
    requireSession: (request: FastifyRequest) => Promise<void>;
  }
  interface FastifyRequest {
    user: AuthUser | undefined;
  }
}

/** Adds `app.authenticate` (any credential) and `app.requireSession` (the person themself). */
export const authPlugin = fp<{ verifier: TokenVerifier; apiKeys: ApiKeyService }>(async (app, { verifier, apiKeys }) => {
  app.decorateRequest('user', undefined);

  const authenticate = async (request: FastifyRequest) => {
    const token = bearerToken(request.headers.authorization);
    if (!token) throw unauthorized();

    if (token.startsWith(API_KEY_PREFIX)) {
      const owner = await apiKeys.authenticate(token);
      if (!owner) throw unauthorized('That API key is not valid. It may have been revoked.');
      request.user = { ...owner, via: 'api_key' };
    } else {
      const result = await verifier.verify(token);
      if (result.t === 'invalid') {
        request.log.info({ reason: result.reason }, 'rejected access token');
        throw unauthorized('Your session has expired. Sign in again.');
      }
      const { userId, email, clientId } = result.identity;
      request.user = { userId, email, via: clientId ? 'oauth' : 'session' };
    }
    request.log = request.log.child({ userId: request.user.userId, via: request.user.via });
  };

  app.decorate('authenticate', authenticate);
  app.decorate('requireSession', async (request: FastifyRequest) => {
    await authenticate(request);
    if (request.user?.via !== 'session') {
      throw new ClientError(403, 'session_required', 'Only the account owner can do this, signed in to the web app.');
    }
  });
});
