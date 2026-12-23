import { Type, type Static } from 'typebox';
import { defineRoute } from '../route';

const Nullable = <T extends Parameters<typeof Type.Union>[0][number]>(schema: T) =>
  Type.Union([schema, Type.Null()]);

/** Palette, type and frame: the settings a custom theme may change. */
export const ThemeManifest = Type.Object(
  {
    look: Type.Optional(Type.Record(Type.String(), Type.Union([Type.String(), Type.Number(), Type.Boolean()]))),
    colors: Type.Optional(Type.Record(Type.String(), Type.String())),
    frame: Type.Optional(Type.Record(Type.String(), Type.Union([Type.String(), Type.Number()]))),
    pieceFonts: Type.Optional(Type.Array(Type.String())),
    fonts: Type.Optional(Type.Record(Type.String(), Type.String())),
  },
  { additionalProperties: true },
);
export type ThemeManifest = Static<typeof ThemeManifest>;

const CategorySummary = Type.Object({
  id: Type.String(),
  title: Type.String(),
  /** Spanish display name and one-line description, for the dashboard. */
  titleEs: Type.Optional(Type.String()),
  blurb: Type.Optional(Type.String()),
  summary: Nullable(Type.String()),
  usage: Nullable(Type.String()),
  groups: Type.Array(Type.String()),
  count: Type.Integer(),
});

export const ThemeSummary = Type.Object({
  /** What a storyboard writes in `"theme"`. */
  slug: Type.String(),
  kind: Type.Union([Type.Literal('theme'), Type.Literal('kit'), Type.Literal('shared')]),
  source: Type.Union([Type.Literal('builtin'), Type.Literal('custom')]),
  title: Type.String(),
  titleEs: Type.Optional(Type.String()),
  blurb: Type.Optional(Type.String()),
  summary: Nullable(Type.String()),
  extends: Nullable(Type.String()),
  colors: Type.Record(Type.String(), Type.String()),
  /** A picture or clip of the theme at work, for its card; null when it has none. */
  previewUrl: Nullable(Type.String()),
  /** Whether a custom theme built on this one repaints its pieces. When false, only shared pieces, fonts and the frame change. */
  recolorable: Type.Boolean(),
  categories: Type.Array(Type.Object({ id: Type.String(), title: Type.String(), titleEs: Type.Optional(Type.String()), count: Type.Integer() })),
});
export type ThemeSummary = Static<typeof ThemeSummary>;

export const ThemeDetail = Type.Object({
  slug: Type.String(),
  kind: ThemeSummary.properties.kind,
  source: ThemeSummary.properties.source,
  title: Type.String(),
  titleEs: Type.Optional(Type.String()),
  blurb: Type.Optional(Type.String()),
  summary: Nullable(Type.String()),
  extends: Nullable(Type.String()),
  /** The settings as they render, with the parent's filled in. */
  manifest: ThemeManifest,
  /** For a custom theme: only the settings it changes. */
  overrides: Nullable(ThemeManifest),
  /** The theme's guidance for composing with it. */
  rules: Nullable(Type.String()),
  categories: Type.Array(CategorySummary),
});
export type ThemeDetail = Static<typeof ThemeDetail>;

export const LibraryItem = Type.Object({
  id: Type.String(),
  name: Type.String(),
  group: Nullable(Type.String()),
  description: Nullable(Type.String()),
  /** Spanish display name and one-line description, for the dashboard. */
  nameEs: Type.Optional(Type.String()),
  blurb: Type.Optional(Type.String()),
  /** How a storyboard names it, for example `overlays/big-word`. */
  ref: Nullable(Type.String()),
  /** A preview to watch or listen to, when the library's files are hosted. */
  previewUrl: Nullable(Type.String()),
  extra: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
});
export type LibraryItem = Static<typeof LibraryItem>;

const SkillSummary = Type.Object({
  id: Type.String(),
  /** `writing`: conversation only. `video`: the video playbooks. `local`: runs scripts on the user's own machine. */
  kind: Type.Union([Type.Literal('writing'), Type.Literal('video'), Type.Literal('local')]),
  /** Written for this service: it names the tools itself. Otherwise it is the open-source text, served with a map from its commands to the tools. */
  ported: Type.Boolean(),
  description: Type.String(),
  argumentHint: Nullable(Type.String()),
});

export const Template = Type.Object({
  id: Type.String(),
  title: Type.String(),
  kind: Type.Union([Type.Literal('storyboard'), Type.Literal('direct')]),
  summary: Nullable(Type.String()),
  inputs: Type.Record(Type.String(), Type.String()),
  example: Nullable(Type.Record(Type.String(), Type.Unknown())),
  readme: Nullable(Type.String()),
});
export type Template = Static<typeof Template>;

/** A font or piece a user added to one of their own themes. */
export const ThemeFile = Type.Object({
  id: Type.String(),
  kind: Type.Union([Type.Literal('font'), Type.Literal('piece'), Type.Literal('shader'), Type.Literal('kit'), Type.Literal('captions'), Type.Literal('lottie'), Type.Literal('art'), Type.Literal('effects'), Type.Literal('transitions')]),
  category: Type.String(),
  /** A piece is named `<category>/<itemId>` in a storyboard; a font by its family. */
  itemId: Type.String(),
  name: Type.String(),
  description: Nullable(Type.String()),
  fileName: Type.String(),
  bytes: Nullable(Type.Integer()),
  status: Type.Union([Type.Literal('pending'), Type.Literal('ready')]),
  /** For a file that holds several items (caption styles, Python effects and transitions): the names a storyboard may use. */
  defines: Type.Optional(Type.Array(Type.String())),
});
export type ThemeFile = Static<typeof ThemeFile>;

const ThemeParams = Type.Object({ slug: Type.String({ minLength: 1, maxLength: 60 }) });

const ThemeWrite = {
  title: Type.String({ minLength: 1, maxLength: 80 }),
  summary: Nullable(Type.String({ maxLength: 600 })),
  manifest: ThemeManifest,
};

export const library = {
  listThemes: defineRoute({
    method: 'GET',
    path: '/v1/library/themes',
    auth: 'user',
    summary: 'Built-in themes, UI kits, the shared collection and your own themes',
    tags: ['library'],
    response: Type.Object({ themes: Type.Array(ThemeSummary) }),
  }),
  getTheme: defineRoute({
    method: 'GET',
    path: '/v1/library/themes/:slug',
    auth: 'user',
    summary: 'One theme: its settings, guidance and categories',
    tags: ['library'],
    params: ThemeParams,
    response: ThemeDetail,
  }),
  listItems: defineRoute({
    method: 'GET',
    path: '/v1/library/themes/:slug/categories/:category',
    auth: 'user',
    summary: 'The pieces, effects, transitions, fonts or sounds in one category of a theme',
    tags: ['library'],
    params: Type.Object({ slug: ThemeParams.properties.slug, category: Type.String({ minLength: 1, maxLength: 40 }) }),
    querystring: Type.Object({
      /** Matches name, id, group and description. */
      search: Type.Optional(Type.String({ maxLength: 80 })),
    }),
    response: Type.Object({ category: CategorySummary, items: Type.Array(LibraryItem) }),
  }),
  listSkills: defineRoute({
    method: 'GET',
    path: '/v1/library/skills',
    auth: 'user',
    summary: 'The writing skills: playbooks for briefs, posts, hooks and repurposing',
    tags: ['library'],
    response: Type.Object({ skills: Type.Array(SkillSummary) }),
  }),
  getSkill: defineRoute({
    method: 'GET',
    path: '/v1/library/skills/:id',
    auth: 'user',
    summary: 'One skill, with its full playbook',
    tags: ['library'],
    params: Type.Object({ id: Type.String({ pattern: '^[a-z0-9-]{1,40}$' }) }),
    response: Type.Object({ ...SkillSummary.properties, body: Type.String(), files: Type.Array(Type.Object({ path: Type.String(), bytes: Type.Integer() })) }),
  }),
  getSkillFile: defineRoute({
    method: 'GET',
    path: '/v1/library/skills/:id/file',
    auth: 'user',
    summary: 'One of the recipes, presets or scripts a skill refers to',
    tags: ['library'],
    params: Type.Object({ id: Type.String({ pattern: '^[a-z0-9-]{1,40}$' }) }),
    querystring: Type.Object({ path: Type.String({ minLength: 1, maxLength: 200 }) }),
    response: Type.Object({ path: Type.String(), text: Type.String() }),
  }),
  listThemeFiles: defineRoute({
    method: 'GET',
    path: '/v1/library/themes/:slug/files',
    auth: 'user',
    summary: 'The fonts and pieces you added to one of your themes',
    tags: ['library'],
    params: ThemeParams,
    response: Type.Object({ files: Type.Array(ThemeFile), codeAllowed: Type.Boolean() }),
  }),
  addThemeFile: defineRoute({
    method: 'POST',
    path: '/v1/library/themes/:slug/files',
    auth: 'user',
    summary: 'Add a font or a piece to one of your themes; returns where to upload the file',
    tags: ['library'],
    params: ThemeParams,
    body: Type.Object(
      {
        /** `art`: a painted picture the theme's pieces show (png, jpg or webp), served at `art/<fileName>` in the theme. */
        kind: Type.Union([Type.Literal('font'), Type.Literal('piece'), Type.Literal('art')]),
        /** For a piece: the category it joins. */
        category: Type.Optional(Type.String({ pattern: '^[a-z0-9]{2,20}$' })),
        itemId: Type.String({ pattern: '^[a-z0-9][a-z0-9-]{0,39}$' }),
        /** A font's family name, or a piece's display name. */
        name: Type.String({ minLength: 1, maxLength: 80 }),
        description: Type.Optional(Type.String({ maxLength: 600 })),
        /** `.ttf`, `.otf` or `.woff2` for a font; `.js` for a piece. */
        fileName: Type.String({ pattern: '^[A-Za-z0-9][A-Za-z0-9_.-]{0,76}\\.(ttf|otf|woff2|js|png|jpg|jpeg|webp)$' }),
        /** A font's weight, or its lowest and highest for a variable font. */
        weights: Type.Optional(Type.Array(Type.Integer({ minimum: 100, maximum: 900 }), { minItems: 1, maxItems: 2 })),
      },
      { additionalProperties: false },
    ),
    response: Type.Object({ file: ThemeFile, upload: Type.Object({ url: Type.String(), method: Type.Literal('PUT'), headers: Type.Record(Type.String(), Type.String()) }) }),
  }),
  saveThemeCode: defineRoute({
    method: 'PUT',
    path: '/v1/library/themes/:slug/code',
    auth: 'user',
    summary: 'Add or replace a piece (JavaScript) or a shader transition (GLSL) in one of your themes',
    tags: ['library'],
    params: ThemeParams,
    body: Type.Object(
      {
        /**
         * `kit`: the theme's own kit.js, in place of its parent's. `captions`: its own caption styles (captions/styles.js),
         * in place of its parent's: the ids are read from the text, which is never run, so each is written as plain text.
         * `lottie`: a Lottie animation, as JSON text, named in a storyboard as `lottie/<itemId>`.
         * `effects`: the theme's own Python effects (effects/theme_effects.py, `EFFECTS = {name: fn}`).
         * `transitions`: its own transitions file (transitions/theme_transitions.py: `PALETTE`, `PIXEL`, `VERTEX`).
         * Both are Python and need `items`; a service that does not run each job in isolation refuses them.
         */
        kind: Type.Union([Type.Literal('piece'), Type.Literal('shader'), Type.Literal('kit'), Type.Literal('captions'), Type.Literal('lottie'), Type.Literal('effects'), Type.Literal('transitions')]),
        /** For `effects` and `transitions`: every name the file defines, as a storyboard will write it. */
        items: Type.Optional(
          Type.Array(
            Type.Object(
              { id: Type.String({ pattern: '^[a-z][a-z0-9_]{0,39}$' }), name: Type.Optional(Type.String({ maxLength: 80 })), description: Type.Optional(Type.String({ maxLength: 600 })) },
              { additionalProperties: false },
            ),
            { maxItems: 60 },
          ),
        ),
        /** For a piece: the category it joins. A shader always joins `transitions`. */
        category: Type.Optional(Type.String({ pattern: '^[a-z0-9]{2,20}$' })),
        /** Pieces use hyphens (`my-card`); shader transitions use underscores (`ink_wipe`), as the built-in ones do. */
        itemId: Type.String({ pattern: '^[a-z0-9][a-z0-9_-]{0,39}$' }),
        name: Type.String({ minLength: 1, maxLength: 80 }),
        description: Type.Optional(Type.String({ maxLength: 600 })),
        code: Type.String({ minLength: 1, maxLength: 600000 }),
      },
      { additionalProperties: false },
    ),
    response: ThemeFile,
  }),
  completeThemeFile: defineRoute({
    method: 'POST',
    path: '/v1/library/themes/:slug/files/:id/complete',
    auth: 'user',
    summary: 'Confirm a theme file has finished uploading',
    tags: ['library'],
    params: Type.Object({ slug: ThemeParams.properties.slug, id: Type.String({ format: 'uuid' }) }),
    response: ThemeFile,
  }),
  readThemeCode: defineRoute({
    method: 'GET',
    path: '/v1/library/themes/:slug/files/:id/code',
    auth: 'user',
    summary: 'The source of a piece, shader, kit, caption styles or animation you saved in one of your themes',
    tags: ['library'],
    params: Type.Object({ slug: ThemeParams.properties.slug, id: Type.String({ format: 'uuid' }) }),
    response: Type.Object({ file: ThemeFile, code: Type.String() }),
  }),
  previewLink: defineRoute({
    method: 'GET',
    path: '/v1/library/preview-link',
    auth: 'user',
    summary: 'A link that lets this browser see your own themes drawn live on the preview service, for an hour',
    tags: ['library'],
    /** Open `<url>&to=<path on the preview service>`: it remembers who is looking, then goes to that page. */
    response: Type.Object({ url: Type.String() }),
  }),
  readSource: defineRoute({
    method: 'GET',
    path: '/v1/library/source',
    auth: 'user',
    summary: 'A source file of the built-in library: a theme’s kit, a piece, its caption styles, a shared helper',
    tags: ['library'],
    /** A path inside the library, such as `themes/glass/kit.js` or `_shared/common/overlays/pieces/stat-card.js`. */
    querystring: Type.Object({ path: Type.String({ pattern: '^(themes|ui|_shared)(/[A-Za-z0-9_][A-Za-z0-9_.-]{0,80}){1,6}\\.(js|mjs|json|md|glsl|py|css)$' }) }),
    response: Type.Object({ path: Type.String(), text: Type.String() }),
  }),
  deleteThemeFile: defineRoute({
    method: 'DELETE',
    path: '/v1/library/themes/:slug/files/:id',
    auth: 'user',
    summary: 'Remove a font or piece from one of your themes',
    tags: ['library'],
    params: Type.Object({ slug: ThemeParams.properties.slug, id: Type.String({ format: 'uuid' }) }),
    response: Type.Object({ deleted: Type.Literal(true) }),
  }),
  listTemplates: defineRoute({
    method: 'GET',
    path: '/v1/library/templates',
    auth: 'user',
    summary: 'Templates: reusable video structures that turn a short spec into a project',
    tags: ['library'],
    response: Type.Object({ templates: Type.Array(Template) }),
  }),
  createTheme: defineRoute({
    method: 'POST',
    path: '/v1/library/themes',
    auth: 'user',
    summary: 'Create your own theme on top of a built-in one',
    tags: ['library'],
    body: Type.Object(
      {
        slug: Type.String({ minLength: 2, maxLength: 40 }),
        extends: Type.String({ minLength: 1, maxLength: 40 }),
        title: ThemeWrite.title,
        summary: Type.Optional(ThemeWrite.summary),
        manifest: Type.Optional(ThemeWrite.manifest),
      },
      { additionalProperties: false },
    ),
    response: ThemeDetail,
  }),
  updateTheme: defineRoute({
    method: 'PATCH',
    path: '/v1/library/themes/:slug',
    auth: 'user',
    summary: 'Change one of your own themes',
    tags: ['library'],
    params: ThemeParams,
    body: Type.Object(
      {
        title: Type.Optional(ThemeWrite.title),
        summary: Type.Optional(ThemeWrite.summary),
        /** Replaces the theme's own settings as a whole. */
        manifest: Type.Optional(ThemeWrite.manifest),
      },
      { additionalProperties: false },
    ),
    response: ThemeDetail,
  }),
  deleteTheme: defineRoute({
    method: 'DELETE',
    path: '/v1/library/themes/:slug',
    auth: 'user',
    summary: 'Delete one of your own themes',
    tags: ['library'],
    params: ThemeParams,
    response: Type.Object({ deleted: Type.Literal(true) }),
  }),
};
