import { Type, type Static } from 'typebox';
import { Timestamp } from '../common';
import { defineRoute } from '../route';

const Nullable = <T extends Parameters<typeof Type.Union>[0][number]>(schema: T) =>
  Type.Union([schema, Type.Null()]);

/** Authored JSON; its rules are enforced by the checker, not by this schema. */
const Storyboard = Type.Record(Type.String(), Type.Unknown());
const Plan = Type.Record(Type.String(), Type.Unknown());

export const ProjectName = Type.String({ pattern: '^[a-z0-9][a-z0-9-]{0,59}$' });

export const CheckResult = Type.Object({
  /** Empty when the storyboard is valid. Each entry says what is wrong and how to fix it. */
  problems: Type.Array(Type.String()),
  /** The running order, when the storyboard is valid. */
  summary: Nullable(Type.String()),
});
export type CheckResult = Static<typeof CheckResult>;

export const Approval = Type.Object({
  /**
   * `approved`: the storyboard as it stands may be made into a video.
   * `editing`: a video exists; changes from the user's notes need no new approval.
   * `changed`: approved once, then edited before any video was made.
   * `none`: never approved.
   */
  state: Type.Union([Type.Literal('approved'), Type.Literal('editing'), Type.Literal('changed'), Type.Literal('none')]),
  /** May the final video be made now? */
  approved: Type.Boolean(),
  approvedRevision: Nullable(Type.Integer()),
  approvedAt: Nullable(Timestamp),
});
export type Approval = Static<typeof Approval>;

export const Section = Type.Object({
  id: Type.String(),
  title: Type.String(),
  /** What the section is for: hook, demo, ask … */
  job: Type.String(),
  start: Type.Number(),
  end: Type.Number(),
  /** For a shot storyboard: the shots in it. */
  shots: Type.Optional(Type.Array(Type.String())),
});
export type Section = Static<typeof Section>;

export const ProjectSummary = Type.Object({
  name: ProjectName,
  title: Nullable(Type.String()),
  kind: Type.Union([Type.Literal('shots'), Type.Literal('footage')]),
  theme: Nullable(Type.String()),
  revision: Type.Integer(),
  approval: Approval,
  /** When the first video was made; null while there is none. From then on, edits need no new approval. */
  madeAt: Nullable(Timestamp),
  /** When it was put away; null while it is in the list of videos. */
  archivedAt: Nullable(Timestamp),
  /** When the user marked the video finished; null while it is still being worked on. */
  finishedAt: Nullable(Timestamp),
  /** Something to show for it in a list: the video once there is one, else the first drawn scene; null before either. */
  preview: Nullable(Type.Object({ kind: Type.Union([Type.Literal('video'), Type.Literal('image')]), url: Type.String() })),
  /** What is going on with it, for the list of videos: notes waiting for the agent, a job running now, a last change that failed. */
  activity: Type.Object({ openNotes: Type.Integer(), working: Type.Boolean(), failed: Type.Boolean() }),
  createdAt: Timestamp,
  updatedAt: Timestamp,
});
export type ProjectSummary = Static<typeof ProjectSummary>;

export const Project = Type.Object({
  ...ProjectSummary.properties,
  storyboard: Storyboard,
  plan: Nullable(Plan),
  check: CheckResult,
  /** The video's length in seconds, when the storyboard is valid. */
  duration: Nullable(Type.Number()),
  /** The video's sections with their times, when the storyboard is valid. */
  sections: Type.Array(Section),
  /** What is on screen over time, row by row (graphics, layout, effects, transitions, sounds, captions, words). */
  lanes: Type.Array(Type.Object({ id: Type.String(), label: Type.String(), items: Type.Array(Type.Object({ start: Type.Number(), end: Type.Number(), label: Type.String(), detail: Type.Optional(Type.String()) })) })),
});
export type Project = Static<typeof Project>;

export const ProjectRevision = Type.Object({
  revision: Type.Integer(),
  source: Type.String(),
  createdAt: Timestamp,
});

const Params = Type.Object({ name: ProjectName });
const Source = Type.Optional(Type.Union([Type.Literal('web'), Type.Literal('mcp'), Type.Literal('api')]));

export const projects = {
  list: defineRoute({
    method: 'GET',
    path: '/v1/projects',
    auth: 'user',
    summary: 'Your projects, most recently changed first',
    tags: ['projects'],
    response: Type.Object({ projects: Type.Array(ProjectSummary) }),
  }),
  create: defineRoute({
    method: 'POST',
    path: '/v1/projects',
    auth: 'user',
    summary: 'Start a project',
    tags: ['projects'],
    body: Type.Object(
      { name: ProjectName, storyboard: Type.Optional(Storyboard), plan: Type.Optional(Nullable(Plan)), source: Source },
      { additionalProperties: false },
    ),
    response: Project,
  }),
  get: defineRoute({
    method: 'GET',
    path: '/v1/projects/:name',
    auth: 'user',
    summary: 'One project with its storyboard, plan, check result and approval',
    tags: ['projects'],
    params: Params,
    response: Project,
  }),
  saveStoryboard: defineRoute({
    method: 'PUT',
    path: '/v1/projects/:name/storyboard',
    auth: 'user',
    summary: 'Replace the storyboard (and optionally the plan), then check it',
    tags: ['projects'],
    params: Params,
    body: Type.Object(
      {
        storyboard: Storyboard,
        /** Left out: the plan stays as it is. Null: the plan is removed. */
        plan: Type.Optional(Nullable(Plan)),
        /** The revision this edit was based on. A mismatch is refused, so two editors cannot overwrite each other. */
        expectedRevision: Type.Optional(Type.Integer()),
        source: Source,
      },
      { additionalProperties: false },
    ),
    response: Project,
  }),
  approve: defineRoute({
    method: 'POST',
    path: '/v1/projects/:name/approval',
    // The sign-off is the user's own: an agent holding a key or an OAuth grant cannot give it.
    auth: 'session',
    summary: 'Record the user’s approval of the storyboard as it stands',
    tags: ['projects'],
    params: Params,
    body: Type.Object({ revision: Type.Integer() }, { additionalProperties: false }),
    response: Project,
  }),
  revokeApproval: defineRoute({
    method: 'DELETE',
    path: '/v1/projects/:name/approval',
    auth: 'user',
    summary: 'Withdraw the approval',
    tags: ['projects'],
    params: Params,
    response: Project,
  }),
  preview: defineRoute({
    method: 'POST',
    path: '/v1/projects/:name/preview',
    auth: 'user',
    summary: 'A link that plays the storyboard live, as a rough draft, for the next hour',
    tags: ['projects'],
    params: Params,
    response: Type.Object({ url: Type.String() }),
  }),
  finish: defineRoute({
    method: 'POST',
    path: '/v1/projects/:name/final',
    // The user says when a video is done.
    auth: 'session',
    summary: 'Mark the video finished and keep this version as out/final.mp4',
    tags: ['projects'],
    params: Params,
    /** Which version to keep: the current video, or an earlier one such as `out/cut-v2.mp4`. */
    body: Type.Object({ file: Type.Optional(Type.String({ pattern: '^out/cut(-v[0-9]{1,3})?\\.mp4$' })) }, { additionalProperties: false }),
    response: Project,
  }),
  reopen: defineRoute({
    method: 'DELETE',
    path: '/v1/projects/:name/final',
    auth: 'session',
    summary: 'Reopen a finished video for more changes',
    tags: ['projects'],
    params: Params,
    response: Project,
  }),
  history: defineRoute({
    method: 'GET',
    path: '/v1/projects/:name/history',
    auth: 'user',
    summary: 'The section changes made to the finished video, newest first: what `undo` can take back',
    tags: ['projects'],
    params: Params,
    response: Type.Object({
      changes: Type.Array(Type.Object({ id: Type.String(), section: Type.String(), label: Type.String(), start: Type.Number(), end: Type.Number(), made: Type.String() })),
      /** Earlier whole videos kept beside the current one, such as `out/cut-v1.mp4`. */
      versions: Type.Array(Type.String()),
    }),
  }),
  listRevisions: defineRoute({
    method: 'GET',
    path: '/v1/projects/:name/revisions',
    auth: 'user',
    summary: 'Earlier saved storyboards, newest first',
    tags: ['projects'],
    params: Params,
    response: Type.Object({ revisions: Type.Array(ProjectRevision) }),
  }),
  restoreRevision: defineRoute({
    method: 'POST',
    path: '/v1/projects/:name/revisions/:revision/restore',
    auth: 'user',
    summary: 'Bring an earlier storyboard back as the newest revision',
    tags: ['projects'],
    params: Type.Object({ name: ProjectName, revision: Type.Integer({ minimum: 1 }) }),
    response: Project,
  }),
  update: defineRoute({
    method: 'PATCH',
    path: '/v1/projects/:name',
    auth: 'user',
    summary: 'Rename a project, or put it away (archive) or bring it back',
    tags: ['projects'],
    params: Params,
    body: Type.Object({ name: Type.Optional(ProjectName), archived: Type.Optional(Type.Boolean()) }, { additionalProperties: false, minProperties: 1 }),
    response: Project,
  }),
  duplicate: defineRoute({
    method: 'POST',
    path: '/v1/projects/:name/duplicate',
    auth: 'user',
    summary: 'Start a new project from a copy of this one: its storyboard, plan and uploaded files, without its videos or approval',
    tags: ['projects'],
    params: Params,
    body: Type.Object({ name: ProjectName }, { additionalProperties: false }),
    response: Project,
  }),
  delete: defineRoute({
    method: 'DELETE',
    path: '/v1/projects/:name',
    auth: 'user',
    summary: 'Delete a project and its history',
    tags: ['projects'],
    params: Params,
    response: Type.Object({ deleted: Type.Literal(true) }),
  }),
};
