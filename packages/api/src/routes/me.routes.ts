import { ApiSpec } from '@contentskills/api-schema';
import type { FastifyInstance } from 'fastify';
import { route } from '../lib/route';
import type { UserService } from '../services/user.service';

export function meRoutes(app: FastifyInstance, options: { users: UserService }) {
  const { users } = options;
  route(app, ApiSpec.me.get, async ({ user }) => users.ensure(user));
  route(app, ApiSpec.me.update, async ({ user, body }) => {
    await users.ensure(user);
    return (await users.update(user.userId, body))!;
  });
}
