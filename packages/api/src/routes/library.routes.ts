import { ApiSpec, type ThemeDetail } from '@contentskills/api-schema';
import { signToken } from '@contentskills/shared';
import type { FastifyInstance } from 'fastify';
import { ClientError, notFound } from '../lib/errors';
import { route } from '../lib/route';
import { MAX_THEME_FILES, type ThemeFileService } from '../services/theme-file.service';
import type { UserService } from '../services/user.service';
import { MAX_CUSTOM_THEMES, type LibraryService, type ThemeWriteResult } from '../services/library.service';

const CODE_DISABLED = 'Adding your own pieces and shaders is switched off on this service. Fonts, colours and frame can still be changed.';
const BUILTIN = 'Built-in themes cannot be changed. Create your own theme that extends it instead.';

function written(result: ThemeWriteResult): ThemeDetail {
  switch (result.t) {
    case 'ok':
      return result.theme;
    case 'invalid':
      throw new ClientError(422, 'theme_invalid', result.issues.join(' '));
    case 'slug_taken':
      throw new ClientError(409, 'theme_slug_taken', 'You already have a theme with that id.');
    case 'limit_reached':
      throw new ClientError(409, 'theme_limit_reached', `You can keep up to ${MAX_CUSTOM_THEMES} themes. Delete one first.`);
    case 'builtin':
      throw new ClientError(403, 'theme_builtin', BUILTIN);
    case 'not_found':
      throw notFound('That theme');
  }
}

export function libraryRoutes(app: FastifyInstance, options: { library: LibraryService; users: UserService; themeFiles: ThemeFileService; sourceUrl?: string | null; preview?: { url: string; secret: string }; fetch?: typeof fetch }) {
  const { library } = options;

  // A user's own theme is drawn live from their own files, which the preview service serves only to them. This is
  // how their browser tells it who is looking: good for an hour, for themes only (no project).
  route(app, ApiSpec.library.previewLink, async ({ user }) => {
    const { preview } = options;
    if (!preview) throw new ClientError(404, 'preview_unavailable', 'Live previews are not set up on this service.');
    return { url: `${preview.url.replace(/\/+$/, '')}/library-start?token=${signToken({ userId: user.userId, library: true }, preview.secret, 3600)}` };
  });

  route(app, ApiSpec.library.readThemeCode, async ({ user, params }) => {
    const found = await options.themeFiles.readCode(user.userId, params.slug, params.id);
    if (!found) throw notFound('That file');
    return found;
  });

  // The built-in library's own source, for an agent about to write a piece or a kit in its style. The files are the
  // open-source repo's, already public on the preview service; the path is checked by the contract's pattern.
  route(app, ApiSpec.library.readSource, async ({ query }) => {
    if (!options.sourceUrl) throw new ClientError(503, 'source_unavailable', 'The library’s source files are not available on this service.');
    const response = await (options.fetch ?? fetch)(`${options.sourceUrl}/${query.path}`, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
    if (!response?.ok) throw new ClientError(404, 'source_not_found', `There is no ${query.path} in the library. List a theme’s items for the names it has.`);
    const text = await response.text();
    if (text.length > 400_000) throw new ClientError(413, 'source_too_large', 'That file is too large to read here.');
    return { path: query.path, text };
  });

  route(app, ApiSpec.library.listThemes, async ({ user }) => ({ themes: await library.listThemes(user.userId) }));

  const { themeFiles } = options;
  route(app, ApiSpec.library.listThemeFiles, async ({ user, params }) => {
    const files = await themeFiles.list(user.userId, params.slug);
    if (!files) throw notFound('That theme');
    return { files, codeAllowed: themeFiles.codeAllowed };
  });
  route(app, ApiSpec.library.addThemeFile, async ({ user, params, body }) => {
    const result = await themeFiles.add(user.userId, params.slug, body);
    switch (result.t) {
      case 'ok':
        return { file: result.file, upload: result.upload };
      case 'theme_not_found':
        throw notFound('That theme');
      case 'code_disabled':
        throw new ClientError(403, 'custom_code_disabled', CODE_DISABLED);
      case 'invalid':
        throw new ClientError(422, 'theme_file_invalid', result.message);
      case 'taken':
        throw new ClientError(409, 'theme_file_taken', 'This theme already has an item with that id. Remove it first, or choose another id.');
      case 'limit_reached':
        throw new ClientError(409, 'theme_file_limit_reached', `A theme holds up to ${MAX_THEME_FILES} files of its own.`);
    }
  });
  route(app, ApiSpec.library.saveThemeCode, async ({ user, params, body }) => {
    const result = await themeFiles.saveCode(user.userId, params.slug, body);
    switch (result.t) {
      case 'ok':
        return result.file;
      case 'theme_not_found':
        throw notFound('That theme');
      case 'code_disabled':
        throw new ClientError(403, 'custom_code_disabled', CODE_DISABLED);
      case 'invalid':
        throw new ClientError(422, 'theme_code_invalid', result.message);
      case 'limit_reached':
        throw new ClientError(409, 'theme_file_limit_reached', `A theme holds up to ${MAX_THEME_FILES} files of its own.`);
    }
  });
  route(app, ApiSpec.library.completeThemeFile, async ({ user, params }) => {
    const result = await themeFiles.complete(user.userId, params.slug, params.id);
    if (result === 'not_found') throw notFound('That file');
    if (result === 'not_uploaded') throw new ClientError(409, 'file_not_uploaded', 'The file has not arrived yet. Send its bytes to the upload link first.');
    if (result === 'too_large') throw new ClientError(413, 'theme_file_too_large', 'That file is too large: a font can be up to 8 MB and a piece up to 300 KB.');
    return result;
  });
  route(app, ApiSpec.library.deleteThemeFile, async ({ user, params }) => {
    if (!(await themeFiles.delete(user.userId, params.slug, params.id))) throw notFound('That file');
    return { deleted: true as const };
  });

  route(app, ApiSpec.library.listSkills, async () => ({ skills: library.listSkills() }));
  route(app, ApiSpec.library.getSkill, async ({ params }) => {
    const skill = library.getSkill(params.id);
    if (!skill) throw notFound('That skill');
    return skill;
  });
  route(app, ApiSpec.library.getSkillFile, async ({ params, query }) => {
    const file = library.getSkillFile(params.id, query.path);
    if (!file) throw notFound('That file');
    return file;
  });
  route(app, ApiSpec.library.listTemplates, async () => ({ templates: library.listTemplates() }));

  route(app, ApiSpec.library.getTheme, async ({ user, params }) => {
    const theme = await library.getTheme(user.userId, params.slug);
    if (!theme) throw notFound('That theme');
    return theme;
  });

  route(app, ApiSpec.library.listItems, async ({ user, params, query }) => {
    const result = await library.listItems(user.userId, params.slug, params.category, query.search);
    if (!result) throw notFound('That theme or category');
    return result;
  });

  route(app, ApiSpec.library.createTheme, async ({ user, body }) => {
    // Themes belong to a user row, which may not exist yet for a new user.
    await options.users.ensure(user);
    return written(await library.createTheme(user.userId, body));
  });

  route(app, ApiSpec.library.updateTheme, async ({ user, params, body }) =>
    written(await library.updateTheme(user.userId, params.slug, body)),
  );

  route(app, ApiSpec.library.deleteTheme, async ({ user, params }) => {
    await themeFiles.removeAll(user.userId, params.slug);
    const result = await library.deleteTheme(user.userId, params.slug);
    if (result === 'builtin') throw new ClientError(403, 'theme_builtin', BUILTIN);
    if (result === 'not_found') throw notFound('That theme');
    return { deleted: true as const };
  });
}
