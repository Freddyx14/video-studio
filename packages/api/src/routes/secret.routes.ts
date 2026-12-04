import { ApiSpec } from '@contentskills/api-schema';
import type { FastifyInstance } from 'fastify';
import { ClientError } from '../lib/errors';
import { route } from '../lib/route';
import type { SecretService } from '../services/secret.service';
import type { UserService } from '../services/user.service';

export function secretRoutes(app: FastifyInstance, options: { secrets: SecretService; users: UserService }) {
  const { secrets, users } = options;
  const requireAvailable = () => {
    if (!secrets.available) throw new ClientError(404, 'secrets_unavailable', 'This service is not set up to store your own keys.');
  };

  route(app, ApiSpec.secrets.get, async ({ user }) => secrets.status(user.userId));

  route(app, ApiSpec.secrets.setElevenLabs, async ({ user, body }) => {
    requireAvailable();
    await users.ensure(user);
    await secrets.set(user.userId, 'elevenlabs', body.value);
    return secrets.status(user.userId);
  });

  route(app, ApiSpec.secrets.removeElevenLabs, async ({ user }) => {
    await secrets.remove(user.userId, 'elevenlabs');
    return secrets.status(user.userId);
  });
}
