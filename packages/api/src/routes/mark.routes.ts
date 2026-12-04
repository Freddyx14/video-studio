import { ApiSpec, type Mark } from '@contentskills/api-schema';
import type { FastifyInstance } from 'fastify';
import { ClientError, notFound } from '../lib/errors';
import { route } from '../lib/route';
import { MAX_MARKS, type MarkResult, type MarkService } from '../services/mark.service';

function unwrap(result: MarkResult): Mark {
  switch (result.t) {
    case 'ok':
      return result.mark;
    case 'not_found':
      throw notFound('That note');
    case 'invalid':
      throw new ClientError(422, 'mark_invalid', result.message);
    case 'limit_reached':
      throw new ClientError(409, 'mark_limit_reached', `A project holds up to ${MAX_MARKS} notes. Remove finished ones first.`);
  }
}

export function markRoutes(app: FastifyInstance, options: { marks: MarkService }) {
  const { marks } = options;

  route(app, ApiSpec.marks.list, async ({ user, params }) => {
    const list = await marks.list(user.userId, params.name);
    if (!list) throw notFound('That project');
    return { marks: list };
  });
  route(app, ApiSpec.marks.add, async ({ user, params, body }) => unwrap(await marks.add(user.userId, params.name, body)));
  route(app, ApiSpec.marks.update, async ({ user, params, body }) => unwrap(await marks.update(user.userId, params.name, params.id, body)));
  route(app, ApiSpec.marks.remove, async ({ user, params }) => {
    if (!(await marks.remove(user.userId, params.name, params.id))) throw notFound('That note');
    return { deleted: true as const };
  });
}
