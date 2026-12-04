import { ApiSpec } from '@contentskills/api-schema';
import type { FastifyInstance } from 'fastify';
import { ClientError, notFound } from '../lib/errors';
import { route } from '../lib/route';
import { MAX_API_KEYS, type ApiKeyService } from '../services/api-key.service';
import type { UserService } from '../services/user.service';

export function apiKeyRoutes(app: FastifyInstance, options: { apiKeys: ApiKeyService; users: UserService }) {
  const { apiKeys, users } = options;

  route(app, ApiSpec.apiKeys.list, async ({ user }) => ({ keys: await apiKeys.list(user.userId) }));

  route(app, ApiSpec.apiKeys.create, async ({ user, body }) => {
    if (!body.name.trim()) throw new ClientError(422, 'api_key_name_missing', 'Give the key a name, so you can tell your keys apart.');
    await users.ensure(user);
    const created = await apiKeys.create(user.userId, body.name);
    if (created === 'limit_reached') {
      throw new ClientError(409, 'api_key_limit_reached', `You can keep up to ${MAX_API_KEYS} API keys. Revoke one first.`);
    }
    return created;
  });

  route(app, ApiSpec.apiKeys.revoke, async ({ user, params }) => {
    if (!(await apiKeys.revoke(user.userId, params.id))) throw notFound('That API key');
    return { deleted: true as const };
  });
}
