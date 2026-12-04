import { Type, type Static } from 'typebox';
import { Uuid } from '../common';
import { defineRoute } from '../route';
import { UploadTarget } from './files';
import { ProjectName } from './projects';

const Nullable = <T extends Parameters<typeof Type.Union>[0][number]>(schema: T) => Type.Union([schema, Type.Null()]);

const FOLDERS = '(references|raw-videos|style|weeks)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,4}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,76}';
/** A text file of the brand workspace: a calendar, a post, a style and its instructions. */
export const BrandTextPath = Type.String({ pattern: `^${FOLDERS}\\.(md|json)$` });
/** A picture or clip of the brand workspace: slides, a post's video, references, raw clips, an avatar. */
export const BrandMediaPath = Type.String({ pattern: `^${FOLDERS}\\.(png|jpg|jpeg|webp|mp4|mov|webm)$` });
const Prefix = Type.String({ pattern: '^(references|raw-videos|style|weeks)(/[A-Za-z0-9_][A-Za-z0-9_.-]{0,80}){0,5}/?$' });

export const BrandFile = Type.Object({
  id: Uuid,
  /** Where it sits in the workspace, for example `weeks/2026-11-30/01-mon-ig-carousel/post.md`. */
  path: Type.String(),
  bytes: Nullable(Type.Integer()),
  status: Type.Union([Type.Literal('pending'), Type.Literal('ready')]),
  /** A link to read it; null until it has arrived. */
  url: Nullable(Type.String()),
});
export type BrandFile = Static<typeof BrandFile>;

const Look = Type.Object({ paper: Type.Optional(Type.String()), ink: Type.Optional(Type.String()), accent: Type.Optional(Type.String()), accent2: Type.Optional(Type.String()) });
const Fonts = Type.Object({ display: Type.Optional(Type.String()), text: Type.Optional(Type.String()) });
const StudioPost = Type.Object({
  folder: Type.String(),
  title: Type.String(),
  day: Type.String(),
  dateIso: Type.String(),
  dateLabel: Type.String(),
  platform: Type.String(),
  format: Type.String(),
  pillar: Type.String(),
  goal: Type.String(),
  keyword: Type.String(),
  status: Type.String(),
  hook: Type.String(),
  caption: Type.String(),
  script: Type.String(),
  /** Links to the slides, in order. */
  slides: Type.Array(Type.String()),
  video: Nullable(Type.String()),
  tweets: Type.Array(Type.String()),
});
const CarouselStyle = Type.Object({ id: Type.String(), label: Type.String(), desc: Type.String(), isDefault: Type.Boolean(), slides: Type.Array(Type.String()), colors: Look, fonts: Fonts, instructions: Type.String() });
const VideoStyle = Type.Object({
  id: Type.String(),
  label: Type.String(),
  baseTheme: Type.String(),
  desc: Type.String(),
  colors: Look,
  fonts: Fonts,
  instructions: Type.String(),
  isDefault: Type.Boolean(),
  /** A built-in theme the user has adjusted for their brand. */
  isCustomized: Type.Optional(Type.Boolean()),
  bestWith: Type.Optional(Type.String()),
  thumbUrl: Type.Optional(Nullable(Type.String())),
  previewImage: Type.Optional(Nullable(Type.String())),
  previewVideo: Type.Optional(Nullable(Type.String())),
});
/**
 * The Brand Studio's three boards, read from the brand workspace as the open-source Studio reads its folder
 * (skills/personal-brand-os/scripts/open-viewer.mjs, scanStudioData), with links the browser can open.
 */
export const StudioData = Type.Object({
  brand: Type.Object({ displayName: Type.String(), handle: Type.String(), avatar: Nullable(Type.String()), accent: Type.String() }),
  active: Type.Object({ carousel: Type.String(), carouselLabel: Type.String(), video: Type.String(), videoLabel: Type.String() }),
  weeks: Type.Array(Type.Object({ id: Type.String(), startDate: Type.String(), label: Type.String(), posts: Type.Array(StudioPost) })),
  carouselStyles: Type.Object({
    /** The three starter templates every workspace has. */
    builtin: Type.Array(Type.Object({ id: Type.String(), label: Type.String(), accent: Type.String(), isDefault: Type.Boolean() })),
    custom: Type.Array(CarouselStyle),
  }),
  /** `custom`: styles saved in the workspace. `themes`: the library's themes, each with the brand's own adjustments if it has any. */
  videoStyles: Type.Object({ custom: Type.Array(VideoStyle), themes: Type.Array(VideoStyle) }),
});
export type StudioData = Static<typeof StudioData>;

/** A carousel being rendered: the open-source render-carousel.mjs, run on the service. */
export const CarouselJob = Type.Object({
  id: Uuid,
  status: Type.Union([Type.Literal('queued'), Type.Literal('running'), Type.Literal('succeeded'), Type.Literal('failed')]),
  step: Nullable(Type.String()),
  error: Nullable(Type.String()),
  /** The post folder the slides are written to. */
  out: Type.String(),
  /** The slides it made, once it has succeeded. */
  slides: Type.Array(BrandFile),
});
export type CarouselJob = Static<typeof CarouselJob>;

export const brand = {
  renderCarousel: defineRoute({
    method: 'POST',
    path: '/v1/brand/carousels',
    auth: 'user',
    summary: 'Render a carousel: a style and a slides file from the brand workspace become slide-01.png … in a post folder',
    tags: ['brand'],
    body: Type.Object(
      {
        /** The style to draw in, for example `style/carousels/warm-paper/style.json`. */
        style: BrandTextPath,
        /** The slides to draw, for example `weeks/2026-11-30/01-mon-ig-carousel/_src/slides.json`. */
        slides: BrandTextPath,
        /** The post folder the PNGs go to, for example `weeks/2026-11-30/01-mon-ig-carousel`. */
        out: Type.String({ pattern: '^(weeks|style)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){1,4}$' }),
      },
      { additionalProperties: false },
    ),
    response: CarouselJob,
  }),
  carouselJob: defineRoute({
    method: 'GET',
    path: '/v1/brand/carousels/:id',
    auth: 'user',
    summary: 'How a carousel render is going, and the slides it made',
    tags: ['brand'],
    params: Type.Object({ id: Uuid }),
    response: CarouselJob,
  }),
  listFiles: defineRoute({
    method: 'GET',
    path: '/v1/brand/files',
    auth: 'user',
    summary: 'The files of your brand workspace: weeks, posts, slides, styles, references, raw clips',
    tags: ['brand'],
    querystring: Type.Object({ prefix: Type.Optional(Prefix) }),
    response: Type.Object({ files: Type.Array(BrandFile) }),
  }),
  readText: defineRoute({
    method: 'GET',
    path: '/v1/brand/text',
    auth: 'user',
    summary: 'Read a text file of the brand workspace',
    tags: ['brand'],
    querystring: Type.Object({ path: BrandTextPath }),
    response: Type.Object({ path: Type.String(), text: Type.String() }),
  }),
  writeText: defineRoute({
    method: 'PUT',
    path: '/v1/brand/text',
    auth: 'user',
    summary: 'Write a text file of the brand workspace (a calendar, a post, a style)',
    tags: ['brand'],
    body: Type.Object({ path: BrandTextPath, text: Type.String({ maxLength: 200_000 }) }, { additionalProperties: false }),
    response: BrandFile,
  }),
  createUpload: defineRoute({
    method: 'POST',
    path: '/v1/brand/uploads',
    auth: 'user',
    summary: 'Get a link to send a picture or clip into the brand workspace',
    tags: ['brand'],
    body: Type.Object({ path: BrandMediaPath }, { additionalProperties: false }),
    response: Type.Object({ file: BrandFile, upload: UploadTarget }),
  }),
  copyFromProject: defineRoute({
    method: 'POST',
    path: '/v1/brand/copies',
    auth: 'user',
    summary: 'Copy a picture or clip from one of your video projects into the brand workspace',
    tags: ['brand'],
    body: Type.Object(
      { project: ProjectName, file: Type.String({ pattern: '^(out|assets|raw)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,3}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(png|jpg|jpeg|webp|mp4|mov|webm)$' }), to: BrandMediaPath },
      { additionalProperties: false },
    ),
    response: BrandFile,
  }),
  copyToProject: defineRoute({
    method: 'POST',
    path: '/v1/brand/copies/to-project',
    auth: 'user',
    summary: 'Copy a picture or clip from the brand workspace into one of your video projects, to work on it there',
    tags: ['brand'],
    body: Type.Object(
      { file: BrandMediaPath, project: ProjectName, to: Type.String({ pattern: '^(assets|raw)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,3}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(png|jpg|jpeg|webp|mp4|mov|webm)$' }) },
      { additionalProperties: false },
    ),
    response: Type.Object({ project: Type.String(), path: Type.String(), bytes: Nullable(Type.Integer()) }),
  }),
  completeUpload: defineRoute({
    method: 'POST',
    path: '/v1/brand/files/:id/complete',
    auth: 'user',
    summary: 'Confirm a brand workspace upload has arrived',
    tags: ['brand'],
    params: Type.Object({ id: Uuid }),
    response: BrandFile,
  }),
  removeFiles: defineRoute({
    method: 'DELETE',
    path: '/v1/brand/files',
    auth: 'user',
    summary: 'Remove a file, or everything under a folder, from the brand workspace',
    tags: ['brand'],
    querystring: Type.Object({ prefix: Prefix }),
    response: Type.Object({ deleted: Type.Integer() }),
  }),
  studioData: defineRoute({
    method: 'GET',
    path: '/v1/brand/studio',
    auth: 'user',
    summary: 'The Brand Studio: your weeks and posts, carousel styles and video styles',
    tags: ['brand'],
    response: StudioData,
  }),
  setDefault: defineRoute({
    method: 'POST',
    path: '/v1/brand/default',
    auth: 'user',
    summary: 'Make a carousel style or a video style the default (a video style also becomes your style profile)',
    tags: ['brand'],
    body: Type.Object({ kind: Type.Union([Type.Literal('carousel'), Type.Literal('video')]), id: Type.String({ pattern: '^[A-Za-z0-9][A-Za-z0-9_-]{0,60}$' }) }, { additionalProperties: false }),
    response: Type.Object({ carousel: Type.String(), video: Type.String() }),
  }),
};
