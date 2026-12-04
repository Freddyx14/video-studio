import { ApiSpec } from '@contentskills/api-schema';
import type { FastifyInstance } from 'fastify';
import { ClientError, notFound } from '../lib/errors';
import { route } from '../lib/route';
import { MAX_MUSIC_BEDS, type MusicService } from '../services/music.service';
import type { UserService } from '../services/user.service';

export function musicRoutes(app: FastifyInstance, options: { music: MusicService; users: UserService }) {
  const { music, users } = options;

  route(app, ApiSpec.music.list, async ({ user }) => ({ beds: await music.list(user.userId) }));

  route(app, ApiSpec.music.add, async ({ user, body }) => {
    await users.ensure(user);
    const result = await music.add(user.userId, body);
    switch (result.t) {
      case 'ok':
        return { bed: result.bed, upload: result.upload };
      case 'taken':
        throw new ClientError(409, 'music_taken', 'You already have a music bed with that id. Remove it first, or choose another id.');
      case 'limit_reached':
        throw new ClientError(409, 'music_limit_reached', `You can keep up to ${MAX_MUSIC_BEDS} music beds. Remove one first.`);
      case 'invalid':
        throw new ClientError(422, 'music_invalid', result.message);
    }
  });

  route(app, ApiSpec.music.complete, async ({ user, params }) => {
    const result = await music.complete(user.userId, params.id);
    if (result === 'not_found') throw notFound('That music bed');
    if (result === 'not_uploaded') throw new ClientError(409, 'file_not_uploaded', 'The file has not arrived yet. Send its bytes to the upload link first.');
    if (result === 'too_large') throw new ClientError(413, 'music_too_large', 'That file is too large: a music bed can be up to 40 MB.');
    return result;
  });

  route(app, ApiSpec.music.remove, async ({ user, params }) => {
    if (!(await music.remove(user.userId, params.id))) throw notFound('That music bed');
    return { deleted: true as const };
  });
}
