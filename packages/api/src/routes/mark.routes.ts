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
    case 'received':
      throw new ClientError(409, 'mark_received', 'The agent already has this note and is working from it. Leave the change as a new note.');
    case 'limit_reached':
      throw new ClientError(409, 'mark_limit_reached', `A project holds up to ${MAX_MARKS} notes. Remove finished ones first.`);
  }
}

export function markRoutes(app: FastifyInstance, options: { marks: MarkService }) {
  const { marks } = options;

  route(app, ApiSpec.marks.list, async ({ user, params }) => {
    const list = await marks.list(user.userId, params.name);
    if (!list) throw notFound('That project');
    return list;
  });
  route(app, ApiSpec.marks.send, async ({ user, params, body }) => {
    const result = await marks.send(user.userId, params.name, body.ids);
    switch (result.t) {
      case 'ok':
        return { marks: result.marks, listening: result.listening };
      case 'not_found':
        throw notFound(result.what === 'project' ? 'That project' : 'One of those notes');
      case 'invalid':
        throw new ClientError(422, 'mark_invalid', result.message);
      case 'finished':
        throw new ClientError(409, 'project_finished', 'This video is finished. Reopen it to send notes.');
    }
  });
  route(
    app,
    ApiSpec.marks.receive,
    async ({ user, params, body }) => {
      const result = await marks.receive(user.userId, params.name, body);
      switch (result.t) {
        case 'ok':
          return { replaced: false, kind: result.kind, marks: result.marks };
        case 'replaced':
          return { replaced: true, kind: result.kind, marks: [] };
        case 'not_found':
          throw notFound('That project');
      }
    },
    // On one computer every listener and every open page calls from the same address. Listeners count on their own
    // (30 a minute each), so waiting for notes never uses up what the web app and the agent's other tools need.
    { rateLimit: { max: 600, timeWindow: '1 minute' } },
  );
  route(app, ApiSpec.marks.add, async ({ user, params, body }) => unwrap(await marks.add(user.userId, params.name, body)));
  route(app, ApiSpec.marks.update, async ({ user, params, body }) => unwrap(await marks.update(user.userId, params.name, params.id, body)));
  route(app, ApiSpec.marks.remove, async ({ user, params }) => {
    if (!(await marks.remove(user.userId, params.name, params.id))) throw notFound('That note');
    return { deleted: true as const };
  });
}
