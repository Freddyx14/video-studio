import { Type, type Static } from 'typebox';
import { Timestamp } from '../common';
import { defineRoute } from '../route';
import { ProjectName } from './projects';

/** `change`: do something differently. `cut`: remove it. `keep`: leave it as it is. `question`: answer before acting. */
export const MarkKind = Type.Union([Type.Literal('change'), Type.Literal('cut'), Type.Literal('keep'), Type.Literal('question')]);
export const MarkStatus = Type.Union([Type.Literal('open'), Type.Literal('in-progress'), Type.Literal('done')]);
/** `storyboard`: a note on one scene before the video is made. `video`: a note on a stretch of the finished video. */
export const MarkStage = Type.Union([Type.Literal('video'), Type.Literal('storyboard')]);

export const Mark = Type.Object({
  /** `m1`, `m2`, …; never reused within a project. */
  id: Type.String(),
  ref: Type.String(),
  section: Type.String(),
  start: Type.Number(),
  end: Type.Number(),
  kind: MarkKind,
  status: MarkStatus,
  note: Type.String(),
  /** What was done about it, written by whoever acted on the note. */
  reply: Type.String(),
  stage: MarkStage,
  /** Screenshots attached to the note: paths in the project, under `review-shots/`. */
  shots: Type.Array(Type.String()),
  createdAt: Timestamp,
  updatedAt: Timestamp,
});
export type Mark = Static<typeof Mark>;

const Seconds = Type.Number({ minimum: 0, maximum: 36000 });
const Shots = Type.Array(Type.String({ pattern: '^review-shots/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(jpg|png)$' }), { maxItems: 8 });
const Params = Type.Object({ name: ProjectName });
const MarkParams = Type.Object({ name: ProjectName, id: Type.String({ pattern: '^m[1-9][0-9]{0,8}$' }) });

export const marks = {
  list: defineRoute({
    method: 'GET',
    path: '/v1/projects/:name/marks',
    auth: 'user',
    summary: 'The review notes on a project, oldest first',
    tags: ['marks'],
    params: Params,
    response: Type.Object({ marks: Type.Array(Mark) }),
  }),
  add: defineRoute({
    method: 'POST',
    path: '/v1/projects/:name/marks',
    auth: 'user',
    summary: 'Leave a note on a scene or on a stretch of the video',
    tags: ['marks'],
    params: Params,
    body: Type.Object(
      {
        start: Seconds,
        end: Seconds,
        note: Type.String({ minLength: 1, maxLength: 2000 }),
        kind: Type.Optional(MarkKind),
        stage: Type.Optional(MarkStage),
        section: Type.Optional(Type.String({ maxLength: 80 })),
        ref: Type.Optional(Type.String({ maxLength: 200 })),
        shots: Type.Optional(Shots),
      },
      { additionalProperties: false },
    ),
    response: Mark,
  }),
  update: defineRoute({
    method: 'PATCH',
    path: '/v1/projects/:name/marks/:id',
    auth: 'user',
    summary: 'Change a note: its text, kind, status, range, or the reply to it',
    tags: ['marks'],
    params: MarkParams,
    body: Type.Object(
      {
        note: Type.Optional(Type.String({ minLength: 1, maxLength: 2000 })),
        reply: Type.Optional(Type.String({ maxLength: 4000 })),
        kind: Type.Optional(MarkKind),
        status: Type.Optional(MarkStatus),
        start: Type.Optional(Seconds),
        end: Type.Optional(Seconds),
        shots: Type.Optional(Shots),
      },
      { additionalProperties: false },
    ),
    response: Mark,
  }),
  remove: defineRoute({
    method: 'DELETE',
    path: '/v1/projects/:name/marks/:id',
    auth: 'user',
    summary: 'Remove a note',
    tags: ['marks'],
    params: MarkParams,
    response: Type.Object({ deleted: Type.Literal(true) }),
  }),
};
