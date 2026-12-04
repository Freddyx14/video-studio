import { Type, type Static } from 'typebox';
import { Uuid } from '../common';
import { defineRoute } from '../route';
import { UploadTarget } from './files';

const Nullable = <T extends Parameters<typeof Type.Union>[0][number]>(schema: T) =>
  Type.Union([schema, Type.Null()]);

export const MusicBed = Type.Object({
  /** Row id, for confirming or removing. */
  id: Uuid,
  /** What a storyboard writes: `"music": {"name": "<slug>"}`. */
  slug: Type.String(),
  name: Type.String(),
  /** Seconds into the track where its main beat lands: start the bed there. */
  beatAt: Nullable(Type.Number()),
  seconds: Nullable(Type.Number()),
  mood: Nullable(Type.String()),
  status: Type.Union([Type.Literal('pending'), Type.Literal('ready')]),
  /** A link to listen to it; null until the file has arrived. */
  url: Nullable(Type.String()),
});
export type MusicBed = Static<typeof MusicBed>;

export const music = {
  list: defineRoute({
    method: 'GET',
    path: '/v1/music',
    auth: 'user',
    summary: 'Your music beds',
    tags: ['music'],
    response: Type.Object({ beds: Type.Array(MusicBed) }),
  }),
  add: defineRoute({
    method: 'POST',
    path: '/v1/music',
    auth: 'user',
    summary: 'Add a music bed you have the right to use; returns where to upload the file',
    tags: ['music'],
    body: Type.Object(
      {
        slug: Type.String({ pattern: '^[a-z0-9][a-z0-9_-]{0,39}$' }),
        name: Type.String({ minLength: 1, maxLength: 80 }),
        fileName: Type.String({ pattern: '^[A-Za-z0-9][A-Za-z0-9_.-]{0,76}\\.(mp3|wav|m4a)$' }),
        beatAt: Type.Optional(Type.Number({ minimum: 0, maximum: 3600 })),
        seconds: Type.Optional(Type.Number({ exclusiveMinimum: 0, maximum: 3600 })),
        mood: Type.Optional(Type.String({ maxLength: 120 })),
      },
      { additionalProperties: false },
    ),
    response: Type.Object({ bed: MusicBed, upload: UploadTarget }),
  }),
  complete: defineRoute({
    method: 'POST',
    path: '/v1/music/:id/complete',
    auth: 'user',
    summary: 'Confirm a music bed has finished uploading',
    tags: ['music'],
    params: Type.Object({ id: Uuid }),
    response: MusicBed,
  }),
  remove: defineRoute({
    method: 'DELETE',
    path: '/v1/music/:id',
    auth: 'user',
    summary: 'Remove one of your music beds',
    tags: ['music'],
    params: Type.Object({ id: Uuid }),
    response: Type.Object({ deleted: Type.Literal(true) }),
  }),
};
