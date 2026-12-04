import { ApiSpec } from '@contentskills/api-schema';
import type { FastifyInstance } from 'fastify';
import { ClientError, notFound } from '../lib/errors';
import { route } from '../lib/route';
import { MAX_FILES_PER_PROJECT, type FileService } from '../services/file.service';

export function fileRoutes(app: FastifyInstance, options: { files: FileService }) {
  const { files } = options;

  route(app, ApiSpec.files.createUpload, async ({ user, params, body }) => {
    const result = await files.createUpload(user.userId, params.name, body);
    if (result.t === 'project_not_found') throw notFound('That project');
    if (result.t === 'limit_reached') {
      throw new ClientError(409, 'file_limit_reached', `A project holds up to ${MAX_FILES_PER_PROJECT} files. Delete some first.`);
    }
    return { file: result.file, upload: result.upload };
  });

  route(app, ApiSpec.files.completeUpload, async ({ user, params }) => {
    const result = await files.complete(user.userId, params.name, params.id);
    if (result === 'not_found') throw notFound('That file');
    if (result === 'not_uploaded') throw new ClientError(409, 'file_not_uploaded', 'The file has not arrived yet. Send its bytes to the upload link first.');
    return result;
  });

  route(app, ApiSpec.files.getWords, async ({ user, params }) => {
    const words = await files.readWords(user.userId, params.name);
    if (!words) throw notFound('Word timings for that project');
    return words as { words: { text: string; start: number; end: number }[] };
  });

  route(app, ApiSpec.files.saveWords, async ({ user, params, body }) => {
    const bad = body.words.findIndex((word) => !(word.end >= word.start));
    if (bad >= 0) throw new ClientError(422, 'words_invalid', `Word ${bad + 1} ("${body.words[bad]!.text}") ends before it starts.`);
    if (!(await files.writeWords(user.userId, params.name, body.words))) throw notFound('That project');
    return { words: body.words.length };
  });

  route(app, ApiSpec.files.list, async ({ user, params, query }) => {
    const list = await files.list(user.userId, params.name, query.prefix);
    if (!list) throw notFound('That project');
    return { files: list };
  });

  route(app, ApiSpec.files.delete, async ({ user, params }) => {
    const result = await files.delete(user.userId, params.name, params.id);
    if (result === 'not_found') throw notFound('That file');
    if (result === 'not_an_upload') throw new ClientError(409, 'file_not_an_upload', 'Only uploaded files can be deleted. Files a job made are replaced by the next job.');
    return { deleted: true as const };
  });
}
