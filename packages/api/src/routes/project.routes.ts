import { ApiSpec, type Project } from '@contentskills/api-schema';
import { signToken } from '@contentskills/shared';
import type { FastifyInstance } from 'fastify';
import { ClientError, notFound } from '../lib/errors';
import { route } from '../lib/route';
import type { FileService } from '../services/file.service';
import type { UserService } from '../services/user.service';
import { MAX_PROJECTS, type ProjectResult, type ProjectService } from '../services/project.service';

function unwrap(result: ProjectResult): Project {
  switch (result.t) {
    case 'ok':
      return result.project;
    case 'not_found':
      throw notFound('That project');
    case 'name_taken':
      throw new ClientError(409, 'project_name_taken', 'You already have a project with that name.');
    case 'limit_reached':
      throw new ClientError(409, 'project_limit_reached', `You can keep up to ${MAX_PROJECTS} projects. Delete one first.`);
    case 'stale':
      throw new ClientError(409, 'project_changed', `The storyboard has changed since you loaded it (it is now revision ${result.revision}). Load it again and reapply your change.`);
    case 'open_notes':
      throw new ClientError(409, 'open_notes', 'There are notes on this storyboard that have not been dealt with. Mark them done, or remove them, then approve.');
    case 'not_made':
      throw new ClientError(409, 'video_not_made', 'There is no video to finish yet. Make the video first.');
    case 'not_valid':
      throw new ClientError(422, 'storyboard_not_valid', `The storyboard has ${result.problems.length} problem(s) to fix before it can be approved: ${result.problems.slice(0, 3).join(' ')}`);
  }
}

export function projectRoutes(
  app: FastifyInstance,
  options: { projects: ProjectService; users: UserService; files: FileService; preview?: { url: string; secret: string } },
) {
  const { projects } = options;

  route(app, ApiSpec.projects.list, async ({ user }) => ({ projects: await projects.list(user.userId) }));

  route(app, ApiSpec.projects.create, async ({ user, body }) => {
    // Projects belong to a user row, which may not exist yet for a new user.
    await options.users.ensure(user);
    return unwrap(await projects.create(user.userId, body));
  });

  route(app, ApiSpec.projects.get, async ({ user, params }) => unwrap(await projects.get(user.userId, params.name)));

  route(app, ApiSpec.projects.saveStoryboard, async ({ user, params, body }) =>
    unwrap(await projects.saveStoryboard(user.userId, params.name, body)),
  );

  route(app, ApiSpec.projects.approve, async ({ user, params, body }) =>
    unwrap(await projects.approve(user.userId, params.name, body.revision)),
  );

  route(app, ApiSpec.projects.revokeApproval, async ({ user, params }) =>
    unwrap(await projects.revokeApproval(user.userId, params.name)),
  );

  route(app, ApiSpec.projects.preview, async ({ user, params }) => {
    const { preview } = options;
    if (!preview) throw new ClientError(404, 'preview_unavailable', 'The live preview is not set up on this service. Draw stills instead.');
    const projectId = await projects.idOf(user.userId, params.name);
    if (!projectId) throw notFound('That project');
    // Good for an hour, for this one project; the preview service turns it into a cookie on its own origin.
    const token = signToken({ userId: user.userId, projectId, project: params.name }, preview.secret, 3600);
    return { url: `${preview.url.replace(/\/+$/, '')}/start?token=${token}` };
  });

  route(app, ApiSpec.projects.finish, async ({ user, params, body }) =>
    unwrap(await projects.finish(user.userId, params.name, (projectId) => options.files.copyWithin(projectId, user.userId, body.file ?? 'out/cut.mp4', 'out/final.mp4'))),
  );

  route(app, ApiSpec.projects.history, async ({ user, params }) => {
    const all = await options.files.list(user.userId, params.name, 'out/');
    const projectId = await projects.idOf(user.userId, params.name);
    if (!all || !projectId) throw notFound('That project');
    const entries = await Promise.all(all.filter((file) => /^out\/history\/[^/]+\/entry\.json$/.test(file.path)).map((file) => options.files.readJson(projectId, file.path)));
    const text = (value: unknown) => (typeof value === 'string' ? value : '');
    const number = (value: unknown) => (typeof value === 'number' ? value : 0);
    return {
      changes: entries
        .filter((entry): entry is Record<string, unknown> => entry !== null && typeof entry.id === 'string')
        .map((entry) => ({ id: text(entry.id), section: text(entry.section), label: text(entry.label), start: number(entry.start), end: number(entry.end), made: text(entry.made) }))
        .sort((a, b) => b.id.localeCompare(a.id)),
      versions: all.filter((file) => /^out\/cut-v\d+\.mp4$/.test(file.path)).map((file) => file.path),
    };
  });
  route(app, ApiSpec.projects.reopen, async ({ user, params }) => unwrap(await projects.reopen(user.userId, params.name)));

  route(app, ApiSpec.projects.listRevisions, async ({ user, params }) => {
    const revisions = await projects.listRevisions(user.userId, params.name);
    if (!revisions) throw notFound('That project');
    return { revisions };
  });

  route(app, ApiSpec.projects.restoreRevision, async ({ user, params }) =>
    unwrap(await projects.restoreRevision(user.userId, params.name, params.revision)),
  );

  route(app, ApiSpec.projects.update, async ({ user, params, body }) => {
    const result = await projects.update(user.userId, params.name, body);
    if (result.t === 'busy') throw new ClientError(409, 'job_in_progress', 'This video is being worked on. Rename it when the job has finished.');
    return unwrap(result);
  });

  route(app, ApiSpec.projects.duplicate, async ({ user, params, body }) =>
    unwrap(await projects.duplicate(user.userId, params.name, body.name, (fromId, toId) => options.files.copyUploads(user.userId, fromId, toId))),
  );

  route(app, ApiSpec.projects.delete, async ({ user, params }) => {
    if (!(await projects.delete(user.userId, params.name, (projectId) => options.files.removeAll(projectId)))) throw notFound('That project');
    return { deleted: true as const };
  });
}
