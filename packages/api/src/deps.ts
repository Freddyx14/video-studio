import type { Db } from '@contentskills/db';
import { builtinCatalog, indexCatalog } from '@contentskills/library';
import type { JobQueue } from '@contentskills/queue';
import type { TokenVerifier } from '@contentskills/shared';
import type { ObjectStorage } from '@contentskills/storage';
import type { ServerDeps } from './server';
import { makeApiKeyService } from './services/api-key.service';
import { makeFileService } from './services/file.service';
import { makeJobService } from './services/job.service';
import { makeLibraryService } from './services/library.service';
import { makeBrandService } from './services/brand.service';
import { makeStudioService } from './services/studio.service';
import { makeMarkService } from './services/mark.service';
import { makeMusicService } from './services/music.service';
import { makeSecretService } from './services/secret.service';
import { makeSettingsService } from './services/settings.service';
import { makeThemeFileService } from './services/theme-file.service';
import { makeProjectStore } from './services/project-store';
import { makeProjectService } from './services/project.service';
import { makeThemeStore } from './services/theme-store';
import { makeUserService } from './services/user.service';

/** Builds every service from the shared infrastructure. Used by the server and by tests. */
/**
 * The themes a theme trial can write a storyboard in: the ones with the title-card pieces it builds from
 * (pipeline/theme-test.mjs skips the rest as reel looks with their own workflow).
 */
const classic = (collection: { kind: string; categories: { id: string; items: { id: string }[] }[] }) => {
  const text = new Set(collection.categories.find((category) => category.id === 'text')?.items.map((item) => item.id));
  return collection.kind === 'theme' && text.has('headline-slam') && (text.has('statement') || text.has('ring-statement'));
};

export function makeDeps(infra: {
  db: Db;
  verifier: TokenVerifier;
  storage: ObjectStorage;
  queue: JobQueue;
  libraryAssetsUrl?: string;
  isPublicUrl?: (url: string) => Promise<boolean>;
  /** Accept user-written pieces (JavaScript) and shaders (GLSL). The renderer must be isolated enough to run them. */
  allowCustomCode?: boolean;
  /** Accept Python effects and transitions in a user's own theme: they run inside the pipeline's process. */
  allowThemePython?: boolean;
  /** Seals users' own service keys. Absent: they cannot be stored. */
  secretsKey?: string;
}): ServerDeps {
  const catalog = indexCatalog(builtinCatalog);
  const library = makeLibraryService({ catalog, store: makeThemeStore(infra.db, { allowPython: infra.allowThemePython === true }), assetsUrl: infra.libraryAssetsUrl });
  const files = makeFileService({ db: infra.db, storage: infra.storage });
  const secrets = makeSecretService({ db: infra.db, secretsKey: infra.secretsKey });
  const settings = makeSettingsService(infra.db);
  const music = makeMusicService({ db: infra.db, storage: infra.storage });
  const projects = makeProjectService({
    store: makeProjectStore(infra.db),
    catalog,
    themesFor: library.themesFor,
    readJson: files.readJson,
    styleFor: (userId) => settings.getStyle(userId),
    stylesFor: (userId) => settings.listStyles(userId),
    musicFor: (userId) => music.names(userId),
    linkFor: (key) => infra.storage.createDownloadUrl(key, 3600),
    hasOpenStoryboardNotes: async (projectId) =>
      Boolean(await infra.db.selectFrom('review_marks').select('number').where('project_id', '=', projectId).where('stage', '=', 'storyboard').where('status', '!=', 'done').limit(1).executeTakeFirst()),
  });
  return {
    verifier: infra.verifier,
    users: makeUserService(infra.db),
    apiKeys: makeApiKeyService(infra.db),
    library,
    projects,
    files,
    jobs: makeJobService({ db: infra.db, queue: infra.queue, projects, files, templates: new Set(catalog.catalog.templates.map((template) => template.id)), themes: new Set(catalog.all().filter(classic).map((collection) => collection.slug)),
      isPublicUrl: infra.isPublicUrl,
      voiceOf: async (userId) => ((await settings.get(userId)).merged as { voice?: { provider?: string } }).voice?.provider,
      hasElevenLabsKey: (userId) => secrets.has(userId, 'elevenlabs'),
    }),
    marks: makeMarkService(infra.db),
    settings,
    secrets,
    music,
    studio: makeStudioService({ db: infra.db, storage: infra.storage, catalog: catalog, assetsUrl: infra.libraryAssetsUrl?.replace(/\/+$/, '') ?? null }),
    brand: makeBrandService({ db: infra.db, storage: infra.storage, queue: infra.queue }),
    themeFiles: makeThemeFileService({ db: infra.db, storage: infra.storage, catalog, allowCode: infra.allowCustomCode === true, allowPython: infra.allowThemePython === true }),
  };
}
