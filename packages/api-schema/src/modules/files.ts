import { Type, type Static } from 'typebox';
import { Timestamp, Uuid } from '../common';
import { defineRoute } from '../route';
import { ProjectName } from './projects';

const Nullable = <T extends Parameters<typeof Type.Union>[0][number]>(schema: T) =>
  Type.Union([schema, Type.Null()]);

export const ProjectFile = Type.Object({
  id: Uuid,
  /** Path inside the project. A storyboard refers to an upload as `projects/<name>/<path>`. */
  path: Type.String(),
  role: Type.Union([Type.Literal('upload'), Type.Literal('output')]),
  contentType: Nullable(Type.String()),
  bytes: Nullable(Type.Integer()),
  status: Type.Union([Type.Literal('pending'), Type.Literal('ready')]),
  /** A link that reads the file for a short time; null until the file is ready. */
  url: Nullable(Type.String()),
  createdAt: Timestamp,
});
export type ProjectFile = Static<typeof ProjectFile>;

/** Where to send the bytes, straight to storage. */
export const UploadTarget = Type.Object({
  url: Type.String(),
  method: Type.Literal('PUT'),
  headers: Type.Record(Type.String(), Type.String()),
});

/**
 * Word timings (`words.json`): what captions are set from. `text` is the word as it should be spelled on screen.
 * Other fields a transcript carries (a probability, a speaker) are kept as they are.
 */
export const Words = Type.Object({
  words: Type.Array(Type.Object({ text: Type.String({ maxLength: 80 }), start: Type.Number({ minimum: 0, maximum: 36000 }), end: Type.Number({ minimum: 0, maximum: 36000 }) }, { additionalProperties: true }), { maxItems: 30000 }),
});

const Params = Type.Object({ name: ProjectName });
const FileParams = Type.Object({ name: ProjectName, id: Uuid });

export const files = {
  createUpload: defineRoute({
    method: 'POST',
    path: '/v1/projects/:name/uploads',
    auth: 'user',
    summary: 'Get a link to upload a media file into a project',
    tags: ['files'],
    params: Params,
    body: Type.Object(
      {
        /**
         * `assets/…` for pictures and clips a storyboard shows, `raw/…` for a raw take to
         * cut, `voice/…` for a recorded voiceover, `review-shots/…` for a screenshot attached to a note. Up to three folders deep. Pictures, video,
         * audio and JSON data only: never anything a renderer could run as code.
         */
        path: Type.String({ pattern: '^(assets|raw|voice|review-shots)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,3}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(jpe?g|png|webp|gif|mp4|mov|m4v|webm|mp3|wav|m4a|aac|ogg|json)$' }),
        /** Media, or the JSON data files that go with it (a recording's word timings). */
        contentType: Type.String({ pattern: '^((image|video|audio)/[A-Za-z0-9.+-]{1,60}|application/json)$' }),
      },
      { additionalProperties: false },
    ),
    response: Type.Object({ file: ProjectFile, upload: UploadTarget }),
  }),
  completeUpload: defineRoute({
    method: 'POST',
    path: '/v1/projects/:name/files/:id/complete',
    auth: 'user',
    summary: 'Confirm an upload has finished',
    tags: ['files'],
    params: FileParams,
    response: ProjectFile,
  }),
  getWords: defineRoute({
    method: 'GET',
    path: '/v1/projects/:name/words',
    auth: 'user',
    summary: 'The word timings of a talking-head video: every word said, with when it starts and ends',
    tags: ['files'],
    params: Params,
    response: Words,
  }),
  saveWords: defineRoute({
    method: 'PUT',
    path: '/v1/projects/:name/words',
    auth: 'user',
    summary: 'Replace the word timings, to fix a misheard word or supply your own transcript',
    tags: ['files'],
    params: Params,
    body: Words,
    response: Type.Object({ words: Type.Integer() }),
  }),
  list: defineRoute({
    method: 'GET',
    path: '/v1/projects/:name/files',
    auth: 'user',
    summary: 'The files of a project, with links to read them',
    tags: ['files'],
    params: Params,
    querystring: Type.Object({ prefix: Type.Optional(Type.String({ maxLength: 120 })) }),
    response: Type.Object({ files: Type.Array(ProjectFile) }),
  }),
  delete: defineRoute({
    method: 'DELETE',
    path: '/v1/projects/:name/files/:id',
    auth: 'user',
    summary: 'Delete an uploaded file',
    tags: ['files'],
    params: FileParams,
    response: Type.Object({ deleted: Type.Literal(true) }),
  }),
};
