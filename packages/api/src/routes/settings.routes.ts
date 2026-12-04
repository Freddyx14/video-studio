import { ApiSpec } from '@contentskills/api-schema';
import type { FastifyInstance } from 'fastify';
import { ClientError, notFound } from '../lib/errors';
import { route } from '../lib/route';
import { MAX_STYLES, type SettingsService } from '../services/settings.service';
import type { UserService } from '../services/user.service';

export function settingsRoutes(app: FastifyInstance, options: { settings: SettingsService; users: UserService }) {
  const { settings, users } = options;

  route(app, ApiSpec.settings.get, async ({ user }) => settings.get(user.userId));

  route(app, ApiSpec.settings.update, async ({ user, body }) => {
    await users.ensure(user);
    const result = await settings.update(user.userId, body.own);
    if ('problems' in result) throw new ClientError(422, 'settings_invalid', result.problems.join(' '));
    return result;
  });

  route(app, ApiSpec.settings.getBrandBrief, async ({ user }) => ({ brief: await settings.getBrandBrief(user.userId) }));
  route(app, ApiSpec.settings.updateBrandBrief, async ({ user, body }) => {
    await users.ensure(user);
    return { brief: await settings.updateBrandBrief(user.userId, body.brief) };
  });

  route(app, ApiSpec.settings.getStyle, async ({ user }) => ({ style: await settings.getStyle(user.userId) }));

  route(app, ApiSpec.settings.listStyles, async ({ user }) => ({ styles: await settings.listStyles(user.userId) }));

  route(app, ApiSpec.settings.saveNamedStyle, async ({ user, params, body }) => {
    await users.ensure(user);
    const result = await settings.saveNamedStyle(user.userId, params.name, body.style);
    if (result === 'limit_reached') throw new ClientError(409, 'style_limit_reached', `You can keep up to ${MAX_STYLES} reference styles. Remove one first.`);
    if (result !== 'ok') throw new ClientError(422, 'style_invalid', result.problems.join(' '));
    return { name: params.name };
  });

  route(app, ApiSpec.settings.deleteNamedStyle, async ({ user, params }) => {
    if (!(await settings.deleteNamedStyle(user.userId, params.name))) throw notFound('That style');
    return { deleted: true as const };
  });

  route(app, ApiSpec.settings.useStyle, async ({ user, params }) => {
    const result = await settings.useStyle(user.userId, params.name);
    if (result === 'not_found') throw notFound('That style');
    if ('problems' in result) throw new ClientError(422, 'style_invalid', result.problems.join(' '));
    return result;
  });

  route(app, ApiSpec.settings.updateStyle, async ({ user, body }) => {
    await users.ensure(user);
    const result = await settings.updateStyle(user.userId, body.style);
    if ('problems' in result) throw new ClientError(422, 'style_invalid', result.problems.join(' '));
    return result;
  });
}
