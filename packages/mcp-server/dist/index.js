// ../shared/src/token-verifier.ts
import { createRemoteJWKSet, jwtVerify } from "jose";
var trimSlash = (url) => url.replace(/\/+$/, "");
function createTokenVerifier(options) {
  const issuer = `${trimSlash(options.authUrl)}/auth/v1`;
  const issuers = [issuer, ...options.extraIssuers ?? []];
  const secret = options.jwtSecret ? new TextEncoder().encode(options.jwtSecret) : null;
  let jwks = null;
  const remoteKeys = () => jwks ??= createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
  return {
    async verify(token) {
      try {
        const checks = { issuer: issuers, audience: "authenticated" };
        const { payload } = secret ? await jwtVerify(token, secret, { ...checks, algorithms: ["HS256"] }) : await jwtVerify(token, remoteKeys(), { ...checks, algorithms: ["RS256", "ES256"] });
        if (!payload.sub) return { t: "invalid", reason: "token has no subject" };
        if (payload.is_anonymous === true) {
          return { t: "invalid", reason: "anonymous sessions are not accepted" };
        }
        return {
          t: "ok",
          identity: {
            userId: payload.sub,
            email: typeof payload.email === "string" && payload.email ? payload.email : null,
            expiresAt: payload.exp ?? 0,
            clientId: typeof payload.client_id === "string" && payload.client_id ? payload.client_id : null
          }
        };
      } catch (error) {
        return { t: "invalid", reason: error instanceof Error ? error.message : "unreadable token" };
      }
    }
  };
}
function bearerToken(header) {
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match?.[1] ?? null;
}

// ../shared/src/env.ts
function readEnv(shape, source = process.env) {
  const out = {};
  const missing = [];
  for (const [name4, spec] of Object.entries(shape)) {
    const raw = source[name4]?.trim();
    const value = raw ? raw : spec.required ? void 0 : spec.default;
    if (spec.required && !value) missing.push(name4);
    out[name4] = value;
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variable${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. See .env.example.`
    );
  }
  return out;
}

// ../shared/src/signed-token.ts
import { createHmac, timingSafeEqual } from "crypto";

// ../shared/src/public-url.ts
import { lookup } from "dns/promises";
import { isIP } from "net";

// ../shared/src/secret-box.ts
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

// ../shared/src/theme-files.ts
var THEME_FILE_LIMITS = { font: 8 * 1024 * 1024, art: 8 * 1024 * 1024, piece: 300 * 1024, kit: 300 * 1024, captions: 300 * 1024, lottie: 600 * 1024, shader: 40 * 1024, effects: 300 * 1024, transitions: 300 * 1024 };

// src/config.ts
function loadConfig(source = process.env) {
  const env = readEnv(
    {
      SUPABASE_AUTH_URL: { required: true },
      SUPABASE_AUTH_JWT_SECRET: { required: false },
      API_URL: { required: false, default: "http://localhost:4000" },
      MCP_URL: { required: false, default: "http://localhost:4100" },
      WEB_URL: { required: false, default: "http://localhost:3000" },
      MCP_PORT: { required: false, default: "4100" },
      MCP_HOST: { required: false, default: "0.0.0.0" },
      LOG_LEVEL: { required: false, default: "info" },
      NODE_ENV: { required: false, default: "development" }
    },
    source
  );
  return {
    auth: { url: env.SUPABASE_AUTH_URL, jwtSecret: env.SUPABASE_AUTH_JWT_SECRET },
    apiUrl: env.API_URL,
    /** The public address MCP clients connect to. */
    publicUrl: env.MCP_URL.replace(/\/+$/, ""),
    webUrl: env.WEB_URL.split(",")[0].trim(),
    port: Number(env.MCP_PORT),
    host: env.MCP_HOST,
    logLevel: env.LOG_LEVEL,
    isDev: env.NODE_ENV === "development"
  };
}

// ../api-schema/src/modules/api-keys.ts
import { Type as Type2 } from "typebox";

// ../api-schema/src/common.ts
import { Type } from "typebox";
var ErrorResponse = Type.Object({
  statusCode: Type.Integer(),
  /** Stable, machine-readable. Clients branch on this, never on `message`. */
  code: Type.String(),
  /** Written for a person; safe to show as-is. */
  message: Type.String(),
  reqId: Type.Optional(Type.String())
});
var Timestamp = Type.String({ format: "date-time" });
var Uuid = Type.String({ format: "uuid" });

// ../api-schema/src/route.ts
var defineRoute = (route) => route;

// ../api-schema/src/modules/api-keys.ts
var ApiKey = Type2.Object({
  id: Uuid,
  name: Type2.String(),
  /** The first characters of the key, to tell keys apart. */
  prefix: Type2.String(),
  lastUsedAt: Type2.Union([Timestamp, Type2.Null()]),
  createdAt: Timestamp
});
var apiKeys = {
  list: defineRoute({
    method: "GET",
    path: "/v1/api-keys",
    auth: "session",
    summary: "Your API keys",
    tags: ["api-keys"],
    response: Type2.Object({ keys: Type2.Array(ApiKey) })
  }),
  create: defineRoute({
    method: "POST",
    path: "/v1/api-keys",
    auth: "session",
    summary: "Create an API key. The key itself is returned once.",
    tags: ["api-keys"],
    body: Type2.Object({ name: Type2.String({ minLength: 1, maxLength: 80 }) }, { additionalProperties: false }),
    response: Type2.Object({ key: Type2.String(), record: ApiKey })
  }),
  revoke: defineRoute({
    method: "DELETE",
    path: "/v1/api-keys/:id",
    auth: "session",
    summary: "Revoke an API key",
    tags: ["api-keys"],
    params: Type2.Object({ id: Uuid }),
    response: Type2.Object({ deleted: Type2.Literal(true) })
  })
};

// ../api-schema/src/modules/files.ts
import { Type as Type4 } from "typebox";

// ../api-schema/src/modules/projects.ts
import { Type as Type3 } from "typebox";
var Nullable = (schema) => Type3.Union([schema, Type3.Null()]);
var Storyboard = Type3.Record(Type3.String(), Type3.Unknown());
var Plan = Type3.Record(Type3.String(), Type3.Unknown());
var ProjectName = Type3.String({ pattern: "^[a-z0-9][a-z0-9-]{0,59}$" });
var CheckResult = Type3.Object({
  /** Empty when the storyboard is valid. Each entry says what is wrong and how to fix it. */
  problems: Type3.Array(Type3.String()),
  /** The running order, when the storyboard is valid. */
  summary: Nullable(Type3.String())
});
var Approval = Type3.Object({
  /**
   * `approved`: the storyboard as it stands may be made into a video.
   * `editing`: a video exists; changes from the user's notes need no new approval.
   * `changed`: approved once, then edited before any video was made.
   * `none`: never approved.
   */
  state: Type3.Union([Type3.Literal("approved"), Type3.Literal("editing"), Type3.Literal("changed"), Type3.Literal("none")]),
  /** May the final video be made now? */
  approved: Type3.Boolean(),
  approvedRevision: Nullable(Type3.Integer()),
  approvedAt: Nullable(Timestamp)
});
var Section = Type3.Object({
  id: Type3.String(),
  title: Type3.String(),
  /** What the section is for: hook, demo, ask … */
  job: Type3.String(),
  start: Type3.Number(),
  end: Type3.Number(),
  /** For a shot storyboard: the shots in it. */
  shots: Type3.Optional(Type3.Array(Type3.String()))
});
var ProjectSummary = Type3.Object({
  name: ProjectName,
  title: Nullable(Type3.String()),
  kind: Type3.Union([Type3.Literal("shots"), Type3.Literal("footage")]),
  theme: Nullable(Type3.String()),
  revision: Type3.Integer(),
  approval: Approval,
  /** When the first video was made; null while there is none. From then on, edits need no new approval. */
  madeAt: Nullable(Timestamp),
  /** When it was put away; null while it is in the list of videos. */
  archivedAt: Nullable(Timestamp),
  /** When the user marked the video finished; null while it is still being worked on. */
  finishedAt: Nullable(Timestamp),
  /** Something to show for it in a list: the video once there is one, else the first drawn scene; null before either. */
  preview: Nullable(Type3.Object({ kind: Type3.Union([Type3.Literal("video"), Type3.Literal("image")]), url: Type3.String() })),
  /** What is going on with it, for the list of videos: notes waiting for the agent, a job running now, a last change that failed. */
  activity: Type3.Object({ openNotes: Type3.Integer(), working: Type3.Boolean(), failed: Type3.Boolean() }),
  createdAt: Timestamp,
  updatedAt: Timestamp
});
var Project = Type3.Object({
  ...ProjectSummary.properties,
  storyboard: Storyboard,
  plan: Nullable(Plan),
  check: CheckResult,
  /** The video's length in seconds, when the storyboard is valid. */
  duration: Nullable(Type3.Number()),
  /** The video's sections with their times, when the storyboard is valid. */
  sections: Type3.Array(Section),
  /** What is on screen over time, row by row (graphics, layout, effects, transitions, sounds, captions, words). */
  lanes: Type3.Array(Type3.Object({ id: Type3.String(), label: Type3.String(), items: Type3.Array(Type3.Object({ start: Type3.Number(), end: Type3.Number(), label: Type3.String(), detail: Type3.Optional(Type3.String()) })) }))
});
var ProjectRevision = Type3.Object({
  revision: Type3.Integer(),
  source: Type3.String(),
  createdAt: Timestamp
});
var Params = Type3.Object({ name: ProjectName });
var Source = Type3.Optional(Type3.Union([Type3.Literal("web"), Type3.Literal("mcp"), Type3.Literal("api")]));
var projects = {
  list: defineRoute({
    method: "GET",
    path: "/v1/projects",
    auth: "user",
    summary: "Your projects, most recently changed first",
    tags: ["projects"],
    response: Type3.Object({ projects: Type3.Array(ProjectSummary) })
  }),
  create: defineRoute({
    method: "POST",
    path: "/v1/projects",
    auth: "user",
    summary: "Start a project",
    tags: ["projects"],
    body: Type3.Object(
      { name: ProjectName, storyboard: Type3.Optional(Storyboard), plan: Type3.Optional(Nullable(Plan)), source: Source },
      { additionalProperties: false }
    ),
    response: Project
  }),
  get: defineRoute({
    method: "GET",
    path: "/v1/projects/:name",
    auth: "user",
    summary: "One project with its storyboard, plan, check result and approval",
    tags: ["projects"],
    params: Params,
    response: Project
  }),
  saveStoryboard: defineRoute({
    method: "PUT",
    path: "/v1/projects/:name/storyboard",
    auth: "user",
    summary: "Replace the storyboard (and optionally the plan), then check it",
    tags: ["projects"],
    params: Params,
    body: Type3.Object(
      {
        storyboard: Storyboard,
        /** Left out: the plan stays as it is. Null: the plan is removed. */
        plan: Type3.Optional(Nullable(Plan)),
        /** The revision this edit was based on. A mismatch is refused, so two editors cannot overwrite each other. */
        expectedRevision: Type3.Optional(Type3.Integer()),
        source: Source
      },
      { additionalProperties: false }
    ),
    response: Project
  }),
  approve: defineRoute({
    method: "POST",
    path: "/v1/projects/:name/approval",
    // The sign-off is the user's own: an agent holding a key or an OAuth grant cannot give it.
    auth: "session",
    summary: "Record the user\u2019s approval of the storyboard as it stands",
    tags: ["projects"],
    params: Params,
    body: Type3.Object({ revision: Type3.Integer() }, { additionalProperties: false }),
    response: Project
  }),
  revokeApproval: defineRoute({
    method: "DELETE",
    path: "/v1/projects/:name/approval",
    auth: "user",
    summary: "Withdraw the approval",
    tags: ["projects"],
    params: Params,
    response: Project
  }),
  preview: defineRoute({
    method: "POST",
    path: "/v1/projects/:name/preview",
    auth: "user",
    summary: "A link that plays the storyboard live, as a rough draft, for the next hour",
    tags: ["projects"],
    params: Params,
    response: Type3.Object({ url: Type3.String() })
  }),
  finish: defineRoute({
    method: "POST",
    path: "/v1/projects/:name/final",
    // The user says when a video is done.
    auth: "session",
    summary: "Mark the video finished and keep this version as out/final.mp4",
    tags: ["projects"],
    params: Params,
    /** Which version to keep: the current video, or an earlier one such as `out/cut-v2.mp4`. */
    body: Type3.Object({ file: Type3.Optional(Type3.String({ pattern: "^out/cut(-v[0-9]{1,3})?\\.mp4$" })) }, { additionalProperties: false }),
    response: Project
  }),
  reopen: defineRoute({
    method: "DELETE",
    path: "/v1/projects/:name/final",
    auth: "session",
    summary: "Reopen a finished video for more changes",
    tags: ["projects"],
    params: Params,
    response: Project
  }),
  history: defineRoute({
    method: "GET",
    path: "/v1/projects/:name/history",
    auth: "user",
    summary: "The section changes made to the finished video, newest first: what `undo` can take back",
    tags: ["projects"],
    params: Params,
    response: Type3.Object({
      changes: Type3.Array(Type3.Object({ id: Type3.String(), section: Type3.String(), label: Type3.String(), start: Type3.Number(), end: Type3.Number(), made: Type3.String() })),
      /** Earlier whole videos kept beside the current one, such as `out/cut-v1.mp4`. */
      versions: Type3.Array(Type3.String())
    })
  }),
  listRevisions: defineRoute({
    method: "GET",
    path: "/v1/projects/:name/revisions",
    auth: "user",
    summary: "Earlier saved storyboards, newest first",
    tags: ["projects"],
    params: Params,
    response: Type3.Object({ revisions: Type3.Array(ProjectRevision) })
  }),
  restoreRevision: defineRoute({
    method: "POST",
    path: "/v1/projects/:name/revisions/:revision/restore",
    auth: "user",
    summary: "Bring an earlier storyboard back as the newest revision",
    tags: ["projects"],
    params: Type3.Object({ name: ProjectName, revision: Type3.Integer({ minimum: 1 }) }),
    response: Project
  }),
  update: defineRoute({
    method: "PATCH",
    path: "/v1/projects/:name",
    auth: "user",
    summary: "Rename a project, or put it away (archive) or bring it back",
    tags: ["projects"],
    params: Params,
    body: Type3.Object({ name: Type3.Optional(ProjectName), archived: Type3.Optional(Type3.Boolean()) }, { additionalProperties: false, minProperties: 1 }),
    response: Project
  }),
  duplicate: defineRoute({
    method: "POST",
    path: "/v1/projects/:name/duplicate",
    auth: "user",
    summary: "Start a new project from a copy of this one: its storyboard, plan and uploaded files, without its videos or approval",
    tags: ["projects"],
    params: Params,
    body: Type3.Object({ name: ProjectName }, { additionalProperties: false }),
    response: Project
  }),
  delete: defineRoute({
    method: "DELETE",
    path: "/v1/projects/:name",
    auth: "user",
    summary: "Delete a project and its history",
    tags: ["projects"],
    params: Params,
    response: Type3.Object({ deleted: Type3.Literal(true) })
  })
};

// ../api-schema/src/modules/files.ts
var Nullable2 = (schema) => Type4.Union([schema, Type4.Null()]);
var ProjectFile = Type4.Object({
  id: Uuid,
  /** Path inside the project. A storyboard refers to an upload as `projects/<name>/<path>`. */
  path: Type4.String(),
  role: Type4.Union([Type4.Literal("upload"), Type4.Literal("output")]),
  contentType: Nullable2(Type4.String()),
  bytes: Nullable2(Type4.Integer()),
  status: Type4.Union([Type4.Literal("pending"), Type4.Literal("ready")]),
  /** A link that reads the file for a short time; null until the file is ready. */
  url: Nullable2(Type4.String()),
  createdAt: Timestamp
});
var UploadTarget = Type4.Object({
  url: Type4.String(),
  method: Type4.Literal("PUT"),
  headers: Type4.Record(Type4.String(), Type4.String())
});
var Words = Type4.Object({
  words: Type4.Array(Type4.Object({ text: Type4.String({ maxLength: 80 }), start: Type4.Number({ minimum: 0, maximum: 36e3 }), end: Type4.Number({ minimum: 0, maximum: 36e3 }) }, { additionalProperties: true }), { maxItems: 3e4 })
});
var Params2 = Type4.Object({ name: ProjectName });
var FileParams = Type4.Object({ name: ProjectName, id: Uuid });
var files = {
  createUpload: defineRoute({
    method: "POST",
    path: "/v1/projects/:name/uploads",
    auth: "user",
    summary: "Get a link to upload a media file into a project",
    tags: ["files"],
    params: Params2,
    body: Type4.Object(
      {
        /**
         * `assets/…` for pictures and clips a storyboard shows, `raw/…` for a raw take to
         * cut, `voice/…` for a recorded voiceover, `review-shots/…` for a screenshot attached to a note. Up to three folders deep. Pictures, video,
         * audio and JSON data only: never anything a renderer could run as code.
         */
        path: Type4.String({ pattern: "^(assets|raw|voice|review-shots)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,3}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(jpe?g|png|webp|gif|mp4|mov|m4v|webm|mp3|wav|m4a|aac|ogg|json)$" }),
        /** Media, or the JSON data files that go with it (a recording's word timings). */
        contentType: Type4.String({ pattern: "^((image|video|audio)/[A-Za-z0-9.+-]{1,60}|application/json)$" })
      },
      { additionalProperties: false }
    ),
    response: Type4.Object({ file: ProjectFile, upload: UploadTarget })
  }),
  completeUpload: defineRoute({
    method: "POST",
    path: "/v1/projects/:name/files/:id/complete",
    auth: "user",
    summary: "Confirm an upload has finished",
    tags: ["files"],
    params: FileParams,
    response: ProjectFile
  }),
  getWords: defineRoute({
    method: "GET",
    path: "/v1/projects/:name/words",
    auth: "user",
    summary: "The word timings of a talking-head video: every word said, with when it starts and ends",
    tags: ["files"],
    params: Params2,
    response: Words
  }),
  saveWords: defineRoute({
    method: "PUT",
    path: "/v1/projects/:name/words",
    auth: "user",
    summary: "Replace the word timings, to fix a misheard word or supply your own transcript",
    tags: ["files"],
    params: Params2,
    body: Words,
    response: Type4.Object({ words: Type4.Integer() })
  }),
  list: defineRoute({
    method: "GET",
    path: "/v1/projects/:name/files",
    auth: "user",
    summary: "The files of a project, with links to read them",
    tags: ["files"],
    params: Params2,
    querystring: Type4.Object({ prefix: Type4.Optional(Type4.String({ maxLength: 120 })) }),
    response: Type4.Object({ files: Type4.Array(ProjectFile) })
  }),
  delete: defineRoute({
    method: "DELETE",
    path: "/v1/projects/:name/files/:id",
    auth: "user",
    summary: "Delete an uploaded file",
    tags: ["files"],
    params: FileParams,
    response: Type4.Object({ deleted: Type4.Literal(true) })
  })
};

// ../api-schema/src/modules/jobs.ts
import { Type as Type5 } from "typebox";
var Nullable3 = (schema) => Type5.Union([schema, Type5.Null()]);
var JobKind = Type5.Union([
  Type5.Literal("stills"),
  Type5.Literal("sketch"),
  Type5.Literal("make"),
  Type5.Literal("cut"),
  Type5.Literal("footage"),
  Type5.Literal("patch"),
  Type5.Literal("undo"),
  Type5.Literal("trim"),
  Type5.Literal("voice"),
  Type5.Literal("template"),
  Type5.Literal("clip"),
  Type5.Literal("style"),
  Type5.Literal("preview"),
  Type5.Literal("frames"),
  Type5.Literal("pace"),
  Type5.Literal("lean"),
  Type5.Literal("carousel"),
  Type5.Literal("transcribe"),
  Type5.Literal("qa"),
  Type5.Literal("combine"),
  Type5.Literal("trial"),
  Type5.Literal("example")
]);
var WORDS = "^[0-9]{1,5}(-[0-9]{1,5})?(,[0-9]{1,5}(-[0-9]{1,5})?){0,199}$";
var Job = Type5.Object({
  id: Uuid,
  project: ProjectName,
  kind: JobKind,
  status: Type5.Union([Type5.Literal("queued"), Type5.Literal("running"), Type5.Literal("succeeded"), Type5.Literal("failed")]),
  /** The storyboard revision the job runs on. */
  revision: Type5.Integer(),
  /** The section a `patch` or `preview` job works on, when it names one. */
  section: Nullable3(Type5.String()),
  /** What it is doing now. */
  step: Nullable3(Type5.String()),
  /** The end of its output. */
  log: Nullable3(Type5.String()),
  error: Nullable3(Type5.String()),
  /** What it made, with links to read each file. Filled when it has succeeded. */
  outputs: Type5.Array(ProjectFile),
  createdAt: Timestamp,
  startedAt: Nullable3(Timestamp),
  finishedAt: Nullable3(Timestamp)
});
var jobs = {
  start: defineRoute({
    method: "POST",
    path: "/v1/projects/:name/jobs",
    auth: "user",
    summary: "Start a render job on a project",
    tags: ["jobs"],
    params: Type5.Object({ name: ProjectName }),
    body: Type5.Object(
      {
        kind: JobKind,
        /** For `cut`: the uploaded raw take, for example `raw/take.mp4`. */
        raw: Type5.Optional(Type5.String({ pattern: "^raw/[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}$" })),
        /** For `make`: finish successfully when the quality check has findings; they are still reported. The video is kept either way. */
        qaWarn: Type5.Optional(Type5.Boolean()),
        /** For `make`: `0.5` makes a half-size draft, quicker to look at while iterating. Default: full size. For `preview`: `1` draws the section at full size (default: draft size). */
        scale: Type5.Optional(Type5.Union([Type5.Literal(0.5), Type5.Literal(1)])),
        /** For `clip`: page width in CSS pixels, seconds to let the page settle, and the tallest capture. */
        width: Type5.Optional(Type5.Integer({ minimum: 320, maximum: 1600 })),
        wait: Type5.Optional(Type5.Integer({ minimum: 0, maximum: 20 })),
        maxHeight: Type5.Optional(Type5.Integer({ minimum: 200, maximum: 4e3 })),
        /** For `pace`: the video in the project to measure, for example `out/cut.mp4` or an uploaded `assets/reference.mp4`. */
        file: Type5.Optional(Type5.String({ pattern: "^(out/cut(-v[0-9]{1,3})?\\.mp4|out/sections/[a-z0-9-]{1,60}\\.mp4|edit/clean\\.mp4|footage\\.mp4|(assets|raw|voice)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,3}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(mp4|mov|m4v|webm|wav|mp3|m4a))$" })),
        /** For `cut`: only print the numbered transcript and what would be removed, without cutting. */
        list: Type5.Optional(Type5.Boolean()),
        /** For `cut`: the planner's dials, as the open-source command takes them (seconds, except `tight` in percent and `lufs`). */
        gap: Type5.Optional(Type5.Number({ minimum: 0, maximum: 3 })),
        padEnd: Type5.Optional(Type5.Number({ minimum: 0, maximum: 2 })),
        padIn: Type5.Optional(Type5.Number({ minimum: 0, maximum: 2 })),
        padOut: Type5.Optional(Type5.Number({ minimum: 0, maximum: 2 })),
        tight: Type5.Optional(Type5.Integer({ minimum: 0, maximum: 100 })),
        lufs: Type5.Optional(Type5.Number({ minimum: -30, maximum: -8 })),
        /** For `cut`: redo only the sound of the cut that exists (levelling and loudness); picture and timings stay. */
        relevel: Type5.Optional(Type5.Boolean()),
        /** For `footage`: start from a clip that is already edited or too short to cut, instead of a cut take. Needs `video`. */
        uncut: Type5.Optional(Type5.Boolean()),
        video: Type5.Optional(Type5.String({ pattern: "^(raw|assets|voice)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,3}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(mp4|mov|m4v|webm|wav|mp3|m4a)$" })),
        /** For `voice` from a recording: only these shots, or take these shots as heard. With `list`, only print the plan. */
        shots: Type5.Optional(Type5.Array(Type5.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,60}$" }), { minItems: 1, maxItems: 60 })),
        accept: Type5.Optional(Type5.Array(Type5.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,60}$" }), { minItems: 1, maxItems: 60 })),
        /** For `make`: draw every frame again, whatever was kept from earlier makes. */
        noCache: Type5.Optional(Type5.Boolean()),
        /** For `frames` with mode "run" and for `lean`: the stretch to draw, in seconds. `fps` for a run of frames. */
        from: Type5.Optional(Type5.Number({ minimum: 0, maximum: 36e3 })),
        to: Type5.Optional(Type5.Number({ minimum: 0, maximum: 36e3 })),
        fps: Type5.Optional(Type5.Integer({ minimum: 1, maximum: 30 })),
        /** For `frames`: skip the preview quality check afterwards. For `lean`: no sound. */
        noCheck: Type5.Optional(Type5.Boolean()),
        noSound: Type5.Optional(Type5.Boolean()),
        /** For `combine`: leave out shots with no usable piece (`partial`), or include every shot with its first candidate that is not rejected (`all`). */
        partial: Type5.Optional(Type5.Boolean()),
        all: Type5.Optional(Type5.Boolean()),
        /** For `trial`: the theme to try, and the script: one spoken line per shot (default: a five-line sample). */
        theme: Type5.Optional(Type5.String({ pattern: "^[a-z0-9][a-z0-9-]{0,39}$" })),
        script: Type5.Optional(Type5.Array(Type5.String({ minLength: 1, maxLength: 400 }), { minItems: 1, maxItems: 40 })),
        /** For `voice`: only list the voices of the user's own ElevenLabs account (read them in the job's log). */
        listElevenLabs: Type5.Optional(Type5.Boolean()),
        /** For `style`: the name to keep the measured style under among the user's reference styles (default "measured"). With `url` instead of `reel`, the reel is downloaded from a public link. */
        styleName: Type5.Optional(Type5.String({ pattern: "^(?!profile$)[a-z0-9][a-z0-9-]{0,39}$" })),
        /** For `sketch`: how many panels across the sheet. For `clip`: device pixels per CSS pixel (default 2). */
        cols: Type5.Optional(Type5.Integer({ minimum: 1, maximum: 8 })),
        density: Type5.Optional(Type5.Integer({ minimum: 1, maximum: 3 })),
        /** For `example`: which worked example. */
        example: Type5.Optional(Type5.Union([Type5.Literal("faceless-ai-voice"), Type5.Literal("talking-head")])),
        /** For `transcribe`: make the transcript the project's own word timings (`words.json`). */
        replaceWords: Type5.Optional(Type5.Boolean()),
        /** For `qa`: check placement, captions and text before the video is made, instead of the finished video. */
        preview: Type5.Optional(Type5.Boolean()),
        /** For `cut`: word numbers from the listed transcript to remove, or to keep although they would be removed: `12-15,40`. */
        drop: Type5.Optional(Type5.String({ pattern: WORDS })),
        keep: Type5.Optional(Type5.String({ pattern: WORDS })),
        /** For `frames`: `scenes` (one per section), `strip` (the whole video at a glance) or `moments` (with `seconds`). */
        mode: Type5.Optional(Type5.Union([Type5.Literal("scenes"), Type5.Literal("strip"), Type5.Literal("moments"), Type5.Literal("run")])),
        seconds: Type5.Optional(Type5.Array(Type5.Number({ minimum: 0, maximum: 36e3 }), { minItems: 1, maxItems: 12 })),
        /** For `patch` and `preview`: a section id, or a range in seconds such as `18.2-20.4`. */
        section: Type5.Optional(Type5.String({ pattern: "^([a-z0-9][a-z0-9-]{0,59}|[0-9]{1,5}(\\.[0-9]{1,3})?-[0-9]{1,5}(\\.[0-9]{1,3})?)$" })),
        /** For `patch`: what changed, in a few words, and the review notes it answers. */
        label: Type5.Optional(Type5.String({ maxLength: 120, pattern: "^[^-].*$" })),
        marks: Type5.Optional(Type5.Array(Type5.String({ pattern: "^m[1-9][0-9]{0,8}$" }), { maxItems: 20 })),
        /** For `undo`: the id of the change to take back, or `last`. */
        change: Type5.Optional(Type5.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$" })),
        /** For `trim`: the stretches to remove, in seconds on the current video. */
        cuts: Type5.Optional(Type5.Array(Type5.Object({ start: Type5.Number({ minimum: 0, maximum: 36e3 }), end: Type5.Number({ minimum: 0, maximum: 36e3 }) }), { minItems: 1, maxItems: 20 })),
        /** For `voice`: the uploaded recording, for example `voice/take.mp3`. */
        recording: Type5.Optional(Type5.String({ pattern: "^voice(/[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}){1,3}$" })),
        /** For `template`: which template, and its spec. File paths in the spec are relative to the project. */
        template: Type5.Optional(Type5.String({ pattern: "^[a-z0-9][a-z0-9-]{0,59}$" })),
        spec: Type5.Optional(Type5.Record(Type5.String(), Type5.Unknown())),
        /** For `clip`: the public page to capture, a name for the source, and passages to locate in it. */
        url: Type5.Optional(Type5.String({ maxLength: 2e3, pattern: "^https?://" })),
        source: Type5.Optional(Type5.String({ pattern: "^[a-z0-9][a-z0-9-]{0,39}$" })),
        quotes: Type5.Optional(Type5.Array(Type5.String({ minLength: 1, maxLength: 400, pattern: "^[^-]" }), { maxItems: 8 })),
        /** For `clip`: the CSS selector of the block to capture, when the page's headline is not found by itself. */
        selector: Type5.Optional(Type5.String({ minLength: 1, maxLength: 200, pattern: "^[^-]" })),
        /** For `style`: the uploaded reel, for example `assets/reel.mp4`. */
        reel: Type5.Optional(Type5.String({ pattern: "^assets(/[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}){1,3}$" }))
      },
      { additionalProperties: false }
    ),
    response: Job
  }),
  list: defineRoute({
    method: "GET",
    path: "/v1/projects/:name/jobs",
    auth: "user",
    summary: "The jobs of a project, newest first",
    tags: ["jobs"],
    params: Type5.Object({ name: ProjectName }),
    response: Type5.Object({ jobs: Type5.Array(Job) })
  }),
  get: defineRoute({
    method: "GET",
    path: "/v1/jobs/:id",
    auth: "user",
    summary: "One job: its status, progress and what it made",
    tags: ["jobs"],
    params: Type5.Object({ id: Uuid }),
    response: Job
  })
};

// ../api-schema/src/modules/library.ts
import { Type as Type6 } from "typebox";
var Nullable4 = (schema) => Type6.Union([schema, Type6.Null()]);
var ThemeManifest = Type6.Object(
  {
    look: Type6.Optional(Type6.Record(Type6.String(), Type6.Union([Type6.String(), Type6.Number(), Type6.Boolean()]))),
    colors: Type6.Optional(Type6.Record(Type6.String(), Type6.String())),
    frame: Type6.Optional(Type6.Record(Type6.String(), Type6.Union([Type6.String(), Type6.Number()]))),
    pieceFonts: Type6.Optional(Type6.Array(Type6.String())),
    fonts: Type6.Optional(Type6.Record(Type6.String(), Type6.String()))
  },
  { additionalProperties: true }
);
var CategorySummary = Type6.Object({
  id: Type6.String(),
  title: Type6.String(),
  summary: Nullable4(Type6.String()),
  usage: Nullable4(Type6.String()),
  groups: Type6.Array(Type6.String()),
  count: Type6.Integer()
});
var ThemeSummary = Type6.Object({
  /** What a storyboard writes in `"theme"`. */
  slug: Type6.String(),
  kind: Type6.Union([Type6.Literal("theme"), Type6.Literal("kit"), Type6.Literal("shared")]),
  source: Type6.Union([Type6.Literal("builtin"), Type6.Literal("custom")]),
  title: Type6.String(),
  summary: Nullable4(Type6.String()),
  extends: Nullable4(Type6.String()),
  colors: Type6.Record(Type6.String(), Type6.String()),
  /** A picture or clip of the theme at work, for its card; null when it has none. */
  previewUrl: Nullable4(Type6.String()),
  /** Whether a custom theme built on this one repaints its pieces. When false, only shared pieces, fonts and the frame change. */
  recolorable: Type6.Boolean(),
  categories: Type6.Array(Type6.Object({ id: Type6.String(), title: Type6.String(), count: Type6.Integer() }))
});
var ThemeDetail = Type6.Object({
  slug: Type6.String(),
  kind: ThemeSummary.properties.kind,
  source: ThemeSummary.properties.source,
  title: Type6.String(),
  summary: Nullable4(Type6.String()),
  extends: Nullable4(Type6.String()),
  /** The settings as they render, with the parent's filled in. */
  manifest: ThemeManifest,
  /** For a custom theme: only the settings it changes. */
  overrides: Nullable4(ThemeManifest),
  /** The theme's guidance for composing with it. */
  rules: Nullable4(Type6.String()),
  categories: Type6.Array(CategorySummary)
});
var LibraryItem = Type6.Object({
  id: Type6.String(),
  name: Type6.String(),
  group: Nullable4(Type6.String()),
  description: Nullable4(Type6.String()),
  /** How a storyboard names it, for example `overlays/big-word`. */
  ref: Nullable4(Type6.String()),
  /** A preview to watch or listen to, when the library's files are hosted. */
  previewUrl: Nullable4(Type6.String()),
  extra: Type6.Optional(Type6.Record(Type6.String(), Type6.Unknown()))
});
var SkillSummary = Type6.Object({
  id: Type6.String(),
  /** `writing`: conversation only. `video`: the video playbooks. `local`: runs scripts on the user's own machine. */
  kind: Type6.Union([Type6.Literal("writing"), Type6.Literal("video"), Type6.Literal("local")]),
  /** Written for this service: it names the tools itself. Otherwise it is the open-source text, served with a map from its commands to the tools. */
  ported: Type6.Boolean(),
  description: Type6.String(),
  argumentHint: Nullable4(Type6.String())
});
var Template = Type6.Object({
  id: Type6.String(),
  title: Type6.String(),
  kind: Type6.Union([Type6.Literal("storyboard"), Type6.Literal("direct")]),
  summary: Nullable4(Type6.String()),
  inputs: Type6.Record(Type6.String(), Type6.String()),
  example: Nullable4(Type6.Record(Type6.String(), Type6.Unknown())),
  readme: Nullable4(Type6.String())
});
var ThemeFile = Type6.Object({
  id: Type6.String(),
  kind: Type6.Union([Type6.Literal("font"), Type6.Literal("piece"), Type6.Literal("shader"), Type6.Literal("kit"), Type6.Literal("captions"), Type6.Literal("lottie"), Type6.Literal("art"), Type6.Literal("effects"), Type6.Literal("transitions")]),
  category: Type6.String(),
  /** A piece is named `<category>/<itemId>` in a storyboard; a font by its family. */
  itemId: Type6.String(),
  name: Type6.String(),
  description: Nullable4(Type6.String()),
  fileName: Type6.String(),
  bytes: Nullable4(Type6.Integer()),
  status: Type6.Union([Type6.Literal("pending"), Type6.Literal("ready")])
});
var ThemeParams = Type6.Object({ slug: Type6.String({ minLength: 1, maxLength: 60 }) });
var ThemeWrite = {
  title: Type6.String({ minLength: 1, maxLength: 80 }),
  summary: Nullable4(Type6.String({ maxLength: 600 })),
  manifest: ThemeManifest
};
var library = {
  listThemes: defineRoute({
    method: "GET",
    path: "/v1/library/themes",
    auth: "user",
    summary: "Built-in themes, UI kits, the shared collection and your own themes",
    tags: ["library"],
    response: Type6.Object({ themes: Type6.Array(ThemeSummary) })
  }),
  getTheme: defineRoute({
    method: "GET",
    path: "/v1/library/themes/:slug",
    auth: "user",
    summary: "One theme: its settings, guidance and categories",
    tags: ["library"],
    params: ThemeParams,
    response: ThemeDetail
  }),
  listItems: defineRoute({
    method: "GET",
    path: "/v1/library/themes/:slug/categories/:category",
    auth: "user",
    summary: "The pieces, effects, transitions, fonts or sounds in one category of a theme",
    tags: ["library"],
    params: Type6.Object({ slug: ThemeParams.properties.slug, category: Type6.String({ minLength: 1, maxLength: 40 }) }),
    querystring: Type6.Object({
      /** Matches name, id, group and description. */
      search: Type6.Optional(Type6.String({ maxLength: 80 }))
    }),
    response: Type6.Object({ category: CategorySummary, items: Type6.Array(LibraryItem) })
  }),
  listSkills: defineRoute({
    method: "GET",
    path: "/v1/library/skills",
    auth: "user",
    summary: "The writing skills: playbooks for briefs, posts, hooks and repurposing",
    tags: ["library"],
    response: Type6.Object({ skills: Type6.Array(SkillSummary) })
  }),
  getSkill: defineRoute({
    method: "GET",
    path: "/v1/library/skills/:id",
    auth: "user",
    summary: "One skill, with its full playbook",
    tags: ["library"],
    params: Type6.Object({ id: Type6.String({ pattern: "^[a-z0-9-]{1,40}$" }) }),
    response: Type6.Object({ ...SkillSummary.properties, body: Type6.String(), files: Type6.Array(Type6.Object({ path: Type6.String(), bytes: Type6.Integer() })) })
  }),
  getSkillFile: defineRoute({
    method: "GET",
    path: "/v1/library/skills/:id/file",
    auth: "user",
    summary: "One of the recipes, presets or scripts a skill refers to",
    tags: ["library"],
    params: Type6.Object({ id: Type6.String({ pattern: "^[a-z0-9-]{1,40}$" }) }),
    querystring: Type6.Object({ path: Type6.String({ minLength: 1, maxLength: 200 }) }),
    response: Type6.Object({ path: Type6.String(), text: Type6.String() })
  }),
  listThemeFiles: defineRoute({
    method: "GET",
    path: "/v1/library/themes/:slug/files",
    auth: "user",
    summary: "The fonts and pieces you added to one of your themes",
    tags: ["library"],
    params: ThemeParams,
    response: Type6.Object({ files: Type6.Array(ThemeFile), codeAllowed: Type6.Boolean() })
  }),
  addThemeFile: defineRoute({
    method: "POST",
    path: "/v1/library/themes/:slug/files",
    auth: "user",
    summary: "Add a font or a piece to one of your themes; returns where to upload the file",
    tags: ["library"],
    params: ThemeParams,
    body: Type6.Object(
      {
        /** `art`: a painted picture the theme's pieces show (png, jpg or webp), served at `art/<fileName>` in the theme. */
        kind: Type6.Union([Type6.Literal("font"), Type6.Literal("piece"), Type6.Literal("art")]),
        /** For a piece: the category it joins. */
        category: Type6.Optional(Type6.String({ pattern: "^[a-z0-9]{2,20}$" })),
        itemId: Type6.String({ pattern: "^[a-z0-9][a-z0-9-]{0,39}$" }),
        /** A font's family name, or a piece's display name. */
        name: Type6.String({ minLength: 1, maxLength: 80 }),
        description: Type6.Optional(Type6.String({ maxLength: 600 })),
        /** `.ttf`, `.otf` or `.woff2` for a font; `.js` for a piece. */
        fileName: Type6.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9_.-]{0,76}\\.(ttf|otf|woff2|js|png|jpg|jpeg|webp)$" }),
        /** A font's weight, or its lowest and highest for a variable font. */
        weights: Type6.Optional(Type6.Array(Type6.Integer({ minimum: 100, maximum: 900 }), { minItems: 1, maxItems: 2 }))
      },
      { additionalProperties: false }
    ),
    response: Type6.Object({ file: ThemeFile, upload: Type6.Object({ url: Type6.String(), method: Type6.Literal("PUT"), headers: Type6.Record(Type6.String(), Type6.String()) }) })
  }),
  saveThemeCode: defineRoute({
    method: "PUT",
    path: "/v1/library/themes/:slug/code",
    auth: "user",
    summary: "Add or replace a piece (JavaScript) or a shader transition (GLSL) in one of your themes",
    tags: ["library"],
    params: ThemeParams,
    body: Type6.Object(
      {
        /**
         * `kit`: the theme's own kit.js, in place of its parent's. `captions`: its own caption styles (captions/styles.js).
         * `lottie`: a Lottie animation, as JSON text, named in a storyboard as `lottie/<itemId>`.
         * `effects`: the theme's own Python effects (effects/theme_effects.py, `EFFECTS = {name: fn}`).
         * `transitions`: its own transitions file (transitions/theme_transitions.py: `PALETTE`, `PIXEL`, `VERTEX`).
         * Both are Python and need `items`; a service that does not run each job in isolation refuses them.
         */
        kind: Type6.Union([Type6.Literal("piece"), Type6.Literal("shader"), Type6.Literal("kit"), Type6.Literal("captions"), Type6.Literal("lottie"), Type6.Literal("effects"), Type6.Literal("transitions")]),
        /** For `effects` and `transitions`: every name the file defines, as a storyboard will write it. */
        items: Type6.Optional(
          Type6.Array(
            Type6.Object(
              { id: Type6.String({ pattern: "^[a-z][a-z0-9_]{0,39}$" }), name: Type6.Optional(Type6.String({ maxLength: 80 })), description: Type6.Optional(Type6.String({ maxLength: 600 })) },
              { additionalProperties: false }
            ),
            { maxItems: 60 }
          )
        ),
        /** For a piece: the category it joins. A shader always joins `transitions`. */
        category: Type6.Optional(Type6.String({ pattern: "^[a-z0-9]{2,20}$" })),
        /** Pieces use hyphens (`my-card`); shader transitions use underscores (`ink_wipe`), as the built-in ones do. */
        itemId: Type6.String({ pattern: "^[a-z0-9][a-z0-9_-]{0,39}$" }),
        name: Type6.String({ minLength: 1, maxLength: 80 }),
        description: Type6.Optional(Type6.String({ maxLength: 600 })),
        code: Type6.String({ minLength: 1, maxLength: 6e5 })
      },
      { additionalProperties: false }
    ),
    response: ThemeFile
  }),
  completeThemeFile: defineRoute({
    method: "POST",
    path: "/v1/library/themes/:slug/files/:id/complete",
    auth: "user",
    summary: "Confirm a theme file has finished uploading",
    tags: ["library"],
    params: Type6.Object({ slug: ThemeParams.properties.slug, id: Type6.String({ format: "uuid" }) }),
    response: ThemeFile
  }),
  readThemeCode: defineRoute({
    method: "GET",
    path: "/v1/library/themes/:slug/files/:id/code",
    auth: "user",
    summary: "The source of a piece, shader, kit, caption styles or animation you saved in one of your themes",
    tags: ["library"],
    params: Type6.Object({ slug: ThemeParams.properties.slug, id: Type6.String({ format: "uuid" }) }),
    response: Type6.Object({ file: ThemeFile, code: Type6.String() })
  }),
  previewLink: defineRoute({
    method: "GET",
    path: "/v1/library/preview-link",
    auth: "user",
    summary: "A link that lets this browser see your own themes drawn live on the preview service, for an hour",
    tags: ["library"],
    /** Open `<url>&to=<path on the preview service>`: it remembers who is looking, then goes to that page. */
    response: Type6.Object({ url: Type6.String() })
  }),
  readSource: defineRoute({
    method: "GET",
    path: "/v1/library/source",
    auth: "user",
    summary: "A source file of the built-in library: a theme\u2019s kit, a piece, its caption styles, a shared helper",
    tags: ["library"],
    /** A path inside the library, such as `themes/glass/kit.js` or `_shared/common/overlays/pieces/stat-card.js`. */
    querystring: Type6.Object({ path: Type6.String({ pattern: "^(themes|ui|_shared)(/[A-Za-z0-9_][A-Za-z0-9_.-]{0,80}){1,6}\\.(js|mjs|json|md|glsl|py|css)$" }) }),
    response: Type6.Object({ path: Type6.String(), text: Type6.String() })
  }),
  deleteThemeFile: defineRoute({
    method: "DELETE",
    path: "/v1/library/themes/:slug/files/:id",
    auth: "user",
    summary: "Remove a font or piece from one of your themes",
    tags: ["library"],
    params: Type6.Object({ slug: ThemeParams.properties.slug, id: Type6.String({ format: "uuid" }) }),
    response: Type6.Object({ deleted: Type6.Literal(true) })
  }),
  listTemplates: defineRoute({
    method: "GET",
    path: "/v1/library/templates",
    auth: "user",
    summary: "Templates: reusable video structures that turn a short spec into a project",
    tags: ["library"],
    response: Type6.Object({ templates: Type6.Array(Template) })
  }),
  createTheme: defineRoute({
    method: "POST",
    path: "/v1/library/themes",
    auth: "user",
    summary: "Create your own theme on top of a built-in one",
    tags: ["library"],
    body: Type6.Object(
      {
        slug: Type6.String({ minLength: 2, maxLength: 40 }),
        extends: Type6.String({ minLength: 1, maxLength: 40 }),
        title: ThemeWrite.title,
        summary: Type6.Optional(ThemeWrite.summary),
        manifest: Type6.Optional(ThemeWrite.manifest)
      },
      { additionalProperties: false }
    ),
    response: ThemeDetail
  }),
  updateTheme: defineRoute({
    method: "PATCH",
    path: "/v1/library/themes/:slug",
    auth: "user",
    summary: "Change one of your own themes",
    tags: ["library"],
    params: ThemeParams,
    body: Type6.Object(
      {
        title: Type6.Optional(ThemeWrite.title),
        summary: Type6.Optional(ThemeWrite.summary),
        /** Replaces the theme's own settings as a whole. */
        manifest: Type6.Optional(ThemeWrite.manifest)
      },
      { additionalProperties: false }
    ),
    response: ThemeDetail
  }),
  deleteTheme: defineRoute({
    method: "DELETE",
    path: "/v1/library/themes/:slug",
    auth: "user",
    summary: "Delete one of your own themes",
    tags: ["library"],
    params: ThemeParams,
    response: Type6.Object({ deleted: Type6.Literal(true) })
  })
};

// ../api-schema/src/modules/marks.ts
import { Type as Type7 } from "typebox";
var MarkKind = Type7.Union([Type7.Literal("change"), Type7.Literal("cut"), Type7.Literal("keep"), Type7.Literal("question")]);
var MarkStatus = Type7.Union([Type7.Literal("open"), Type7.Literal("in-progress"), Type7.Literal("done")]);
var MarkStage = Type7.Union([Type7.Literal("video"), Type7.Literal("storyboard")]);
var Mark = Type7.Object({
  /** `m1`, `m2`, …; never reused within a project. */
  id: Type7.String(),
  ref: Type7.String(),
  section: Type7.String(),
  start: Type7.Number(),
  end: Type7.Number(),
  kind: MarkKind,
  status: MarkStatus,
  note: Type7.String(),
  /** What was done about it, written by whoever acted on the note. */
  reply: Type7.String(),
  stage: MarkStage,
  /** Screenshots attached to the note: paths in the project, under `review-shots/`. */
  shots: Type7.Array(Type7.String()),
  createdAt: Timestamp,
  updatedAt: Timestamp
});
var Seconds = Type7.Number({ minimum: 0, maximum: 36e3 });
var Shots = Type7.Array(Type7.String({ pattern: "^review-shots/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(jpg|png)$" }), { maxItems: 8 });
var Params3 = Type7.Object({ name: ProjectName });
var MarkParams = Type7.Object({ name: ProjectName, id: Type7.String({ pattern: "^m[1-9][0-9]{0,8}$" }) });
var marks = {
  list: defineRoute({
    method: "GET",
    path: "/v1/projects/:name/marks",
    auth: "user",
    summary: "The review notes on a project, oldest first",
    tags: ["marks"],
    params: Params3,
    response: Type7.Object({ marks: Type7.Array(Mark) })
  }),
  add: defineRoute({
    method: "POST",
    path: "/v1/projects/:name/marks",
    auth: "user",
    summary: "Leave a note on a scene or on a stretch of the video",
    tags: ["marks"],
    params: Params3,
    body: Type7.Object(
      {
        start: Seconds,
        end: Seconds,
        note: Type7.String({ minLength: 1, maxLength: 2e3 }),
        kind: Type7.Optional(MarkKind),
        stage: Type7.Optional(MarkStage),
        section: Type7.Optional(Type7.String({ maxLength: 80 })),
        ref: Type7.Optional(Type7.String({ maxLength: 200 })),
        shots: Type7.Optional(Shots)
      },
      { additionalProperties: false }
    ),
    response: Mark
  }),
  update: defineRoute({
    method: "PATCH",
    path: "/v1/projects/:name/marks/:id",
    auth: "user",
    summary: "Change a note: its text, kind, status, range, or the reply to it",
    tags: ["marks"],
    params: MarkParams,
    body: Type7.Object(
      {
        note: Type7.Optional(Type7.String({ minLength: 1, maxLength: 2e3 })),
        reply: Type7.Optional(Type7.String({ maxLength: 4e3 })),
        kind: Type7.Optional(MarkKind),
        status: Type7.Optional(MarkStatus),
        start: Type7.Optional(Seconds),
        end: Type7.Optional(Seconds),
        shots: Type7.Optional(Shots)
      },
      { additionalProperties: false }
    ),
    response: Mark
  }),
  remove: defineRoute({
    method: "DELETE",
    path: "/v1/projects/:name/marks/:id",
    auth: "user",
    summary: "Remove a note",
    tags: ["marks"],
    params: MarkParams,
    response: Type7.Object({ deleted: Type7.Literal(true) })
  })
};

// ../api-schema/src/modules/brand.ts
import { Type as Type8 } from "typebox";
var Nullable5 = (schema) => Type8.Union([schema, Type8.Null()]);
var FOLDERS = "(references|raw-videos|style|weeks)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,4}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,76}";
var BrandTextPath = Type8.String({ pattern: `^${FOLDERS}\\.(md|json)$` });
var BrandMediaPath = Type8.String({ pattern: `^${FOLDERS}\\.(png|jpg|jpeg|webp|mp4|mov|webm)$` });
var Prefix = Type8.String({ pattern: "^(references|raw-videos|style|weeks)(/[A-Za-z0-9_][A-Za-z0-9_.-]{0,80}){0,5}/?$" });
var BrandFile = Type8.Object({
  id: Uuid,
  /** Where it sits in the workspace, for example `weeks/2026-11-30/01-mon-ig-carousel/post.md`. */
  path: Type8.String(),
  bytes: Nullable5(Type8.Integer()),
  status: Type8.Union([Type8.Literal("pending"), Type8.Literal("ready")]),
  /** A link to read it; null until it has arrived. */
  url: Nullable5(Type8.String())
});
var Look = Type8.Object({ paper: Type8.Optional(Type8.String()), ink: Type8.Optional(Type8.String()), accent: Type8.Optional(Type8.String()), accent2: Type8.Optional(Type8.String()) });
var Fonts = Type8.Object({ display: Type8.Optional(Type8.String()), text: Type8.Optional(Type8.String()) });
var StudioPost = Type8.Object({
  folder: Type8.String(),
  title: Type8.String(),
  day: Type8.String(),
  dateIso: Type8.String(),
  dateLabel: Type8.String(),
  platform: Type8.String(),
  format: Type8.String(),
  pillar: Type8.String(),
  goal: Type8.String(),
  keyword: Type8.String(),
  status: Type8.String(),
  hook: Type8.String(),
  caption: Type8.String(),
  script: Type8.String(),
  /** Links to the slides, in order. */
  slides: Type8.Array(Type8.String()),
  video: Nullable5(Type8.String()),
  tweets: Type8.Array(Type8.String())
});
var CarouselStyle = Type8.Object({ id: Type8.String(), label: Type8.String(), desc: Type8.String(), isDefault: Type8.Boolean(), slides: Type8.Array(Type8.String()), colors: Look, fonts: Fonts, instructions: Type8.String() });
var VideoStyle = Type8.Object({
  id: Type8.String(),
  label: Type8.String(),
  baseTheme: Type8.String(),
  desc: Type8.String(),
  colors: Look,
  fonts: Fonts,
  instructions: Type8.String(),
  isDefault: Type8.Boolean(),
  /** A built-in theme the user has adjusted for their brand. */
  isCustomized: Type8.Optional(Type8.Boolean()),
  bestWith: Type8.Optional(Type8.String()),
  thumbUrl: Type8.Optional(Nullable5(Type8.String())),
  previewImage: Type8.Optional(Nullable5(Type8.String())),
  previewVideo: Type8.Optional(Nullable5(Type8.String()))
});
var StudioData = Type8.Object({
  brand: Type8.Object({ displayName: Type8.String(), handle: Type8.String(), avatar: Nullable5(Type8.String()), accent: Type8.String() }),
  active: Type8.Object({ carousel: Type8.String(), carouselLabel: Type8.String(), video: Type8.String(), videoLabel: Type8.String() }),
  weeks: Type8.Array(Type8.Object({ id: Type8.String(), startDate: Type8.String(), label: Type8.String(), posts: Type8.Array(StudioPost) })),
  carouselStyles: Type8.Object({
    /** The three starter templates every workspace has. */
    builtin: Type8.Array(Type8.Object({ id: Type8.String(), label: Type8.String(), accent: Type8.String(), isDefault: Type8.Boolean() })),
    custom: Type8.Array(CarouselStyle)
  }),
  /** `custom`: styles saved in the workspace. `themes`: the library's themes, each with the brand's own adjustments if it has any. */
  videoStyles: Type8.Object({ custom: Type8.Array(VideoStyle), themes: Type8.Array(VideoStyle) })
});
var CarouselJob = Type8.Object({
  id: Uuid,
  status: Type8.Union([Type8.Literal("queued"), Type8.Literal("running"), Type8.Literal("succeeded"), Type8.Literal("failed")]),
  step: Nullable5(Type8.String()),
  error: Nullable5(Type8.String()),
  /** The post folder the slides are written to. */
  out: Type8.String(),
  /** The slides it made, once it has succeeded. */
  slides: Type8.Array(BrandFile)
});
var brand = {
  renderCarousel: defineRoute({
    method: "POST",
    path: "/v1/brand/carousels",
    auth: "user",
    summary: "Render a carousel: a style and a slides file from the brand workspace become slide-01.png \u2026 in a post folder",
    tags: ["brand"],
    body: Type8.Object(
      {
        /** The style to draw in, for example `style/carousels/warm-paper/style.json`. */
        style: BrandTextPath,
        /** The slides to draw, for example `weeks/2026-11-30/01-mon-ig-carousel/_src/slides.json`. */
        slides: BrandTextPath,
        /** The post folder the PNGs go to, for example `weeks/2026-11-30/01-mon-ig-carousel`. */
        out: Type8.String({ pattern: "^(weeks|style)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){1,4}$" })
      },
      { additionalProperties: false }
    ),
    response: CarouselJob
  }),
  carouselJob: defineRoute({
    method: "GET",
    path: "/v1/brand/carousels/:id",
    auth: "user",
    summary: "How a carousel render is going, and the slides it made",
    tags: ["brand"],
    params: Type8.Object({ id: Uuid }),
    response: CarouselJob
  }),
  listFiles: defineRoute({
    method: "GET",
    path: "/v1/brand/files",
    auth: "user",
    summary: "The files of your brand workspace: weeks, posts, slides, styles, references, raw clips",
    tags: ["brand"],
    querystring: Type8.Object({ prefix: Type8.Optional(Prefix) }),
    response: Type8.Object({ files: Type8.Array(BrandFile) })
  }),
  readText: defineRoute({
    method: "GET",
    path: "/v1/brand/text",
    auth: "user",
    summary: "Read a text file of the brand workspace",
    tags: ["brand"],
    querystring: Type8.Object({ path: BrandTextPath }),
    response: Type8.Object({ path: Type8.String(), text: Type8.String() })
  }),
  writeText: defineRoute({
    method: "PUT",
    path: "/v1/brand/text",
    auth: "user",
    summary: "Write a text file of the brand workspace (a calendar, a post, a style)",
    tags: ["brand"],
    body: Type8.Object({ path: BrandTextPath, text: Type8.String({ maxLength: 2e5 }) }, { additionalProperties: false }),
    response: BrandFile
  }),
  createUpload: defineRoute({
    method: "POST",
    path: "/v1/brand/uploads",
    auth: "user",
    summary: "Get a link to send a picture or clip into the brand workspace",
    tags: ["brand"],
    body: Type8.Object({ path: BrandMediaPath }, { additionalProperties: false }),
    response: Type8.Object({ file: BrandFile, upload: UploadTarget })
  }),
  copyFromProject: defineRoute({
    method: "POST",
    path: "/v1/brand/copies",
    auth: "user",
    summary: "Copy a picture or clip from one of your video projects into the brand workspace",
    tags: ["brand"],
    body: Type8.Object(
      { project: ProjectName, file: Type8.String({ pattern: "^(out|assets|raw)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,3}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(png|jpg|jpeg|webp|mp4|mov|webm)$" }), to: BrandMediaPath },
      { additionalProperties: false }
    ),
    response: BrandFile
  }),
  copyToProject: defineRoute({
    method: "POST",
    path: "/v1/brand/copies/to-project",
    auth: "user",
    summary: "Copy a picture or clip from the brand workspace into one of your video projects, to work on it there",
    tags: ["brand"],
    body: Type8.Object(
      { file: BrandMediaPath, project: ProjectName, to: Type8.String({ pattern: "^(assets|raw)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,3}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(png|jpg|jpeg|webp|mp4|mov|webm)$" }) },
      { additionalProperties: false }
    ),
    response: Type8.Object({ project: Type8.String(), path: Type8.String(), bytes: Nullable5(Type8.Integer()) })
  }),
  completeUpload: defineRoute({
    method: "POST",
    path: "/v1/brand/files/:id/complete",
    auth: "user",
    summary: "Confirm a brand workspace upload has arrived",
    tags: ["brand"],
    params: Type8.Object({ id: Uuid }),
    response: BrandFile
  }),
  removeFiles: defineRoute({
    method: "DELETE",
    path: "/v1/brand/files",
    auth: "user",
    summary: "Remove a file, or everything under a folder, from the brand workspace",
    tags: ["brand"],
    querystring: Type8.Object({ prefix: Prefix }),
    response: Type8.Object({ deleted: Type8.Integer() })
  }),
  studioData: defineRoute({
    method: "GET",
    path: "/v1/brand/studio",
    auth: "user",
    summary: "The Brand Studio: your weeks and posts, carousel styles and video styles",
    tags: ["brand"],
    response: StudioData
  }),
  setDefault: defineRoute({
    method: "POST",
    path: "/v1/brand/default",
    auth: "user",
    summary: "Make a carousel style or a video style the default (a video style also becomes your style profile)",
    tags: ["brand"],
    body: Type8.Object({ kind: Type8.Union([Type8.Literal("carousel"), Type8.Literal("video")]), id: Type8.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,60}$" }) }, { additionalProperties: false }),
    response: Type8.Object({ carousel: Type8.String(), video: Type8.String() })
  })
};

// ../api-schema/src/modules/me.ts
import { Type as Type9 } from "typebox";
var User = Type9.Object({
  id: Uuid,
  email: Type9.Union([Type9.String(), Type9.Null()]),
  displayName: Type9.Union([Type9.String(), Type9.Null()]),
  createdAt: Timestamp
});
var me = {
  get: defineRoute({
    method: "GET",
    path: "/v1/me",
    auth: "user",
    summary: "The signed-in user",
    tags: ["me"],
    response: User
  }),
  update: defineRoute({
    method: "PATCH",
    path: "/v1/me",
    auth: "user",
    summary: "Update the signed-in user",
    tags: ["me"],
    body: Type9.Object(
      { displayName: Type9.Union([Type9.String({ minLength: 1, maxLength: 80 }), Type9.Null()]) },
      { additionalProperties: false }
    ),
    response: User
  })
};

// ../api-schema/src/modules/music.ts
import { Type as Type10 } from "typebox";
var Nullable6 = (schema) => Type10.Union([schema, Type10.Null()]);
var MusicBed = Type10.Object({
  /** Row id, for confirming or removing. */
  id: Uuid,
  /** What a storyboard writes: `"music": {"name": "<slug>"}`. */
  slug: Type10.String(),
  name: Type10.String(),
  /** Seconds into the track where its main beat lands: start the bed there. */
  beatAt: Nullable6(Type10.Number()),
  seconds: Nullable6(Type10.Number()),
  mood: Nullable6(Type10.String()),
  status: Type10.Union([Type10.Literal("pending"), Type10.Literal("ready")]),
  /** A link to listen to it; null until the file has arrived. */
  url: Nullable6(Type10.String())
});
var music = {
  list: defineRoute({
    method: "GET",
    path: "/v1/music",
    auth: "user",
    summary: "Your music beds",
    tags: ["music"],
    response: Type10.Object({ beds: Type10.Array(MusicBed) })
  }),
  add: defineRoute({
    method: "POST",
    path: "/v1/music",
    auth: "user",
    summary: "Add a music bed you have the right to use; returns where to upload the file",
    tags: ["music"],
    body: Type10.Object(
      {
        slug: Type10.String({ pattern: "^[a-z0-9][a-z0-9_-]{0,39}$" }),
        name: Type10.String({ minLength: 1, maxLength: 80 }),
        fileName: Type10.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9_.-]{0,76}\\.(mp3|wav|m4a)$" }),
        beatAt: Type10.Optional(Type10.Number({ minimum: 0, maximum: 3600 })),
        seconds: Type10.Optional(Type10.Number({ exclusiveMinimum: 0, maximum: 3600 })),
        mood: Type10.Optional(Type10.String({ maxLength: 120 }))
      },
      { additionalProperties: false }
    ),
    response: Type10.Object({ bed: MusicBed, upload: UploadTarget })
  }),
  complete: defineRoute({
    method: "POST",
    path: "/v1/music/:id/complete",
    auth: "user",
    summary: "Confirm a music bed has finished uploading",
    tags: ["music"],
    params: Type10.Object({ id: Uuid }),
    response: MusicBed
  }),
  remove: defineRoute({
    method: "DELETE",
    path: "/v1/music/:id",
    auth: "user",
    summary: "Remove one of your music beds",
    tags: ["music"],
    params: Type10.Object({ id: Uuid }),
    response: Type10.Object({ deleted: Type10.Literal(true) })
  })
};

// ../api-schema/src/modules/secrets.ts
import { Type as Type11 } from "typebox";
var SecretStatus = Type11.Object({
  elevenlabs: Type11.Union([Type11.Object({ hint: Type11.String() }), Type11.Null()])
});
var secrets = {
  get: defineRoute({
    method: "GET",
    path: "/v1/secrets",
    auth: "session",
    summary: "Which of your own service keys are stored",
    tags: ["secrets"],
    response: SecretStatus
  }),
  setElevenLabs: defineRoute({
    method: "PUT",
    path: "/v1/secrets/elevenlabs",
    auth: "session",
    summary: "Store your ElevenLabs key, for the paid voice",
    tags: ["secrets"],
    body: Type11.Object({ value: Type11.String({ minLength: 8, maxLength: 200, pattern: "^[\\x21-\\x7E]+$" }) }, { additionalProperties: false }),
    response: SecretStatus
  }),
  removeElevenLabs: defineRoute({
    method: "DELETE",
    path: "/v1/secrets/elevenlabs",
    auth: "session",
    summary: "Remove your ElevenLabs key",
    tags: ["secrets"],
    response: SecretStatus
  })
};

// ../api-schema/src/modules/settings.ts
import { Type as Type12 } from "typebox";
var Loose = Type12.Record(Type12.String(), Type12.Unknown());
var Settings = Type12.Object({
  /** What takes effect: the defaults with the user's own values laid over them. */
  merged: Loose,
  /** Only what the user has set. */
  own: Loose
});
var StyleParams = Type12.Object({ name: Type12.String({ pattern: "^(?!profile$)[a-z0-9][a-z0-9-]{0,39}$" }) });
var settings = {
  get: defineRoute({
    method: "GET",
    path: "/v1/settings",
    auth: "user",
    summary: "Your settings: who you are, loudness, captions, voice",
    tags: ["settings"],
    response: Settings
  }),
  update: defineRoute({
    method: "PUT",
    path: "/v1/settings",
    auth: "user",
    summary: "Replace your own settings. Keys you leave out fall back to the defaults.",
    tags: ["settings"],
    body: Type12.Object({ own: Loose }, { additionalProperties: false }),
    response: Settings
  }),
  getBrandBrief: defineRoute({
    method: "GET",
    path: "/v1/brand-brief",
    auth: "user",
    summary: "Your brand brief: what you sell, who buys, your voice",
    tags: ["settings"],
    response: Type12.Object({ brief: Type12.Union([Type12.String(), Type12.Null()]) })
  }),
  updateBrandBrief: defineRoute({
    method: "PUT",
    path: "/v1/brand-brief",
    auth: "user",
    summary: "Replace or remove your brand brief",
    tags: ["settings"],
    body: Type12.Object({ brief: Type12.Union([Type12.String({ maxLength: 2e4 }), Type12.Null()]) }, { additionalProperties: false }),
    response: Type12.Object({ brief: Type12.Union([Type12.String(), Type12.Null()]) })
  }),
  getStyle: defineRoute({
    method: "GET",
    path: "/v1/style",
    auth: "user",
    summary: "Your style profile: your look, laid over any theme",
    tags: ["settings"],
    response: Type12.Object({ style: Type12.Union([Loose, Type12.Null()]) })
  }),
  listStyles: defineRoute({
    method: "GET",
    path: "/v1/styles",
    auth: "user",
    summary: "Your reference styles: looks measured from reels you like, kept by name",
    tags: ["settings"],
    response: Type12.Object({ styles: Type12.Record(Type12.String(), Loose) })
  }),
  saveNamedStyle: defineRoute({
    method: "PUT",
    path: "/v1/styles/:name",
    auth: "user",
    summary: "Save a reference style under a name",
    tags: ["settings"],
    params: StyleParams,
    body: Type12.Object({ style: Loose }, { additionalProperties: false }),
    response: Type12.Object({ name: Type12.String() })
  }),
  deleteNamedStyle: defineRoute({
    method: "DELETE",
    path: "/v1/styles/:name",
    auth: "user",
    summary: "Remove a reference style",
    tags: ["settings"],
    params: StyleParams,
    response: Type12.Object({ deleted: Type12.Literal(true) })
  }),
  useStyle: defineRoute({
    method: "POST",
    path: "/v1/styles/:name/use",
    auth: "user",
    summary: "Make a reference style your style profile, keeping what the profile has learnt",
    tags: ["settings"],
    params: StyleParams,
    response: Type12.Object({ style: Loose })
  }),
  updateStyle: defineRoute({
    method: "PUT",
    path: "/v1/style",
    auth: "user",
    summary: "Replace or remove your style profile",
    tags: ["settings"],
    body: Type12.Object({ style: Type12.Union([Loose, Type12.Null()]) }, { additionalProperties: false }),
    response: Type12.Object({ style: Type12.Union([Loose, Type12.Null()]) })
  })
};

// ../api-schema/src/modules/system.ts
import { Type as Type13 } from "typebox";
var system = {
  health: defineRoute({
    method: "GET",
    path: "/health",
    auth: "public",
    summary: "Liveness check",
    tags: ["system"],
    response: Type13.Object({
      status: Type13.Literal("ok"),
      version: Type13.String()
    })
  })
};

// ../api-schema/src/client.ts
function buildUrl(baseUrl, path, input = {}) {
  const filled = path.replace(/:([A-Za-z0-9_]+)/g, (_, name4) => {
    const value = input.params?.[name4];
    if (value === void 0) throw new Error(`Missing path parameter "${name4}" for ${path}`);
    return encodeURIComponent(String(value));
  });
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(input.query ?? {})) {
    if (value === void 0 || value === null) continue;
    for (const item of Array.isArray(value) ? value : [value]) search.append(key, String(item));
  }
  const query = search.toString();
  return `${baseUrl.replace(/\/+$/, "")}${filled}${query ? `?${query}` : ""}`;
}
async function call(options, route, input, init) {
  const headers = { accept: "application/json" };
  const token = await options.getToken?.();
  if (token) headers.authorization = `Bearer ${token}`;
  const hasBody = route.body !== void 0;
  if (hasBody) headers["content-type"] = "application/json";
  let response;
  try {
    response = await (options.fetch ?? fetch)(buildUrl(options.baseUrl, route.path, input), {
      method: route.method,
      headers,
      body: hasBody ? JSON.stringify(input?.body ?? {}) : void 0,
      signal: init?.signal
    });
  } catch (error2) {
    if (init?.signal?.aborted) throw error2;
    return {
      ok: false,
      status: 0,
      error: { statusCode: 0, code: "network_error", message: "Could not reach the server." }
    };
  }
  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : void 0;
  } catch {
    json = void 0;
  }
  if (response.ok) return { ok: true, status: response.status, data: json };
  const error = json && typeof json === "object" && "code" in json && "message" in json ? json : {
    statusCode: response.status,
    code: "unexpected_response",
    message: `The server answered ${response.status}.`
  };
  return { ok: false, status: response.status, error };
}
function createApiClient(spec, options) {
  const client = {};
  for (const [moduleName, moduleSpec] of Object.entries(spec)) {
    const group = {};
    for (const [routeName, route] of Object.entries(moduleSpec)) {
      group[routeName] = (input, init) => call(options, route, input, init);
    }
    client[moduleName] = group;
  }
  return client;
}

// ../api-schema/src/index.ts
var ApiSpec = { system, me, apiKeys, library, projects, files, jobs, marks, settings, secrets, music, brand };

// src/server.ts
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import Fastify from "fastify";

// src/mcp.ts
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListToolsRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import { Value } from "typebox/value";

// src/tools/skill.tools.ts
import { Type as Type14 } from "typebox";

// src/tools/tool.ts
var ToolError = class extends Error {
};
var defineTool = (tool) => tool;
function unwrap(result) {
  if (result.ok) return result.data;
  throw new ToolError(`${result.error.message} (${result.error.code})`);
}

// src/tools/skill.tools.ts
var WRITING = `How to follow this playbook in ContentSkills:
- "brand-brief.md" is the user's brand brief. Read it with contentskills_get_brand_brief and save it with contentskills_save_brand_brief; never write a file.
- Another skill it names (post-writer, viral-hooks, post-grader \u2026) is fetched with contentskills_get_skill.
- Ask the user its questions in the conversation.

`;
var VIDEO = `How to follow this playbook in ContentSkills (hosted). It was written for a local checkout; here nothing runs on the user's machine. Wherever it names a command or a file, use the tool beside it:
- projects/<name>/storyboard.json, plan.json: read with contentskills_get_project; write with contentskills_create_project or contentskills_save_storyboard (both run "npm run check" and return its problems or the running order).
- npm run stills | sketch | make | cut | footage | patch | undo | trim | voice | template | clip | style: contentskills_start_job with that kind, then contentskills_get_job until it finishes. The quality check runs at the end of "make" and "stills"; its report is in the job's log and in out/qa.json (contentskills_list_files).
- npm run approve: there is no tool. Only the user approves, on the project page the save tool links to. Send the link and stop.
- npm run link / the storyboard page / the review page: the project page link ("reviewUrl").
- npm run review, review.json: contentskills_list_notes and contentskills_update_note.
- npm run mark: the user marks candidates in the live preview on the project page; or set "status" and "pick" in the storyboard yourself.
- library/\u2026, the dashboard, catalog.json files: contentskills_list_themes, contentskills_get_theme, contentskills_list_library_items.
- settings/user.json: contentskills_get_settings and contentskills_update_settings. style/profile.json (npm run style -- use / learn / set / show): contentskills_get_settings returns it, contentskills_save_style writes it. A storyboard uses it with "style": "profile". Reference styles (style/references/<name>, npm run style -- from <file or link> --name / use / show): job kind "style" with "reel" or "url" and "styleName", then contentskills_list_styles, contentskills_save_reference_style, contentskills_use_style; a storyboard may name one with "style": "<name>".
- npm run frames: contentskills_start_job kind "frames" (mode "scenes", "strip", or "moments" with seconds). npm run make -- --section: kind "preview" with "section". npm run cut -- --list / --drop / --keep: kind "cut" with "list", "drop", "keep". npm run undo with no id (the history): contentskills_get_history.
- node pipeline/lean-make.mjs: contentskills_start_job kind "lean". npm run make -- --qa-warn: kind "make" with "qaWarn": true.
- npm run transcribe: kind "transcribe" with "file" (and "replaceWords": true to re-transcribe after a cut). npm run qa: kind "qa" ("preview": true for --preview). Editing words.json: contentskills_get_words and contentskills_save_words.
- npm run cut -- --relevel / --gap / --pad-end \u2026: kind "cut" with "relevel", "gap", "padEnd", "padIn", "padOut", "tight", "lufs". npm run footage -- --uncut: kind "footage" with "uncut": true and "video". npm run voice -- --from \u2026 --shot/--accept/--list: kind "voice" with "recording" and "shots", "accept", "list".
- npm run combine -- --partial / --all: kind "combine". npm run theme-test -- <theme> --script \u2026: kind "trial" with "theme" and "script" on a project named "trial-<theme>". npm run voice -- --list-elevenlabs: kind "voice" with "listElevenLabs": true.
- npm run pace: contentskills_start_job kind "pace" with "file". npm run make -- --scale 0.5: kind "make" with "scale": 0.5.
- npm run watch and its hook do not exist: after sending the user a link, call contentskills_list_notes when they come back.
- A file on the user's computer (a raw take, pictures, a recording): contentskills_create_upload_url, then refer to it as projects/<name>/<path>.
- A new theme or piece: contentskills_create_theme and contentskills_add_theme_file. Building pieces into a built-in theme, build-storyboard scripts, npm run setup and anything under .tools/ do not apply here.
- Another skill it names: contentskills_get_skill. A file it names beside itself: contentskills_get_skill_file.

`;
var LOCAL = `How to follow this playbook with ContentSkills (hosted). This one runs on the user's own machine, with their own keys and at their own cost: use your shell there as the playbook says. Its scripts and recipe files are fetched with contentskills_get_skill_file; save the scripts to a working folder before running them. Bring a finished picture or clip into a project with contentskills_create_upload_url. Parts that open a local viewer do not exist here; show results in the conversation instead.

`;
var BRAND = `How to follow this playbook with ContentSkills (hosted). There is no folder on the user's machine: the brand workspace is kept by this service, and the user watches it in the Brand Studio page of the web app.
- Reading and writing workspace files (weeks/, style/, references/, raw-videos/): contentskills_list_brand_files, contentskills_read_brand_file, contentskills_write_brand_file, contentskills_delete_brand_files. Same paths as the playbook, without a leading "./".
- brand-brief.md: contentskills_get_brand_brief and contentskills_save_brand_brief.
- Pictures and clips (carousel slides, a post's video.mp4, an avatar, references): contentskills_create_brand_upload, then contentskills_complete_brand_upload. Carousel slides are drawn by the service: write style.json and slides.json with contentskills_write_brand_file, then contentskills_render_carousel (the playbook's render-carousel.mjs, same --style, --slides and --out) and contentskills_get_carousel_job. Do not run the script yourself.
- "node \u2026/open-viewer.mjs", "Open my studio/board/carousel styles/video styles": contentskills_open_brand_studio, and give the user the link. Never start a local server.
- Video creation and editing: the make-video playbook's tools here (contentskills_create_project and the rest). "Set as Default" on a video style in the Studio already sets the user's style profile; do not write style/profile.json or settings/user.json.
- Scheduling, Comment-to-DM and analytics: the Blotato connector, as the playbook says.

`;
var prefaceFor = (kind, id, ported = false) => ported ? "" : id === "personal-brand-os" ? BRAND : kind === "writing" ? WRITING : kind === "video" ? VIDEO : LOCAL;
var listSkills = defineTool({
  name: "contentskills_list_skills",
  title: "List skills",
  description: 'Lists the playbooks. Video: "make-video" (the full method for a faceless or talking-head video), "video-rules" (the standing rules: visual plan, pacing, safe zone, approval), "reference" (every storyboard key), "quality-check", "collage". Writing: a brand brief, what to post, writing and grading a post, hooks from 100 proven frameworks, repurposing. Local: AI-generated footage and the brand studio, which run on the user\u2019s machine. Before the first video in a conversation, read "make-video" and "video-rules". When the user asks for any of the others, fetch it with contentskills_get_skill and follow it.',
  input: Type14.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.library.listSkills()).skills
});
var getSkill = defineTool({
  name: "contentskills_get_skill",
  title: "Get a skill",
  description: "Returns one playbook in full, with a note on how its steps map to the tools here, and the names of any recipe or script files it comes with. Follow it step by step.",
  input: Type14.Object({ id: Type14.String({ description: 'Skill id from contentskills_list_skills, for example "post-writer".' }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => {
    const skill = unwrap(await api.library.getSkill({ params: { id: input.id } }));
    return { id: skill.id, playbook: prefaceFor(skill.kind, skill.id, skill.ported) + skill.body, files: skill.files.map((file) => file.path) };
  }
});
var getBrandBrief = defineTool({
  name: "contentskills_get_brand_brief",
  title: "Get the brand brief",
  description: "Returns the user\u2019s brand brief (what they sell, who buys, the action they want, their voice and strong opinion), or null if they have not written one. The writing skills read this first.",
  input: Type14.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.settings.getBrandBrief())
});
var saveBrandBrief = defineTool({
  name: "contentskills_save_brand_brief",
  title: "Save the brand brief",
  description: "Saves the user\u2019s brand brief as Markdown, replacing the one before. Write it with the brand-brief skill, from the user\u2019s own answers.",
  input: Type14.Object({ brief: Type14.String({ description: "The whole brief, in Markdown." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.settings.updateBrandBrief({ body: { brief: input.brief } }))
});
var getSkillFile = defineTool({
  name: "contentskills_get_skill_file",
  title: "Get a file a skill refers to",
  description: "Returns one of the files a playbook comes with: a model recipe, a preset, a script, a reference page.",
  input: Type14.Object({ id: Type14.String({ description: "Skill id." }), path: Type14.String({ description: 'A path from the "files" list of contentskills_get_skill, for example "models/nano-banana-2.md".' }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.library.getSkillFile({ params: { id: input.id }, query: { path: input.path } }))
});
var skillTools = [listSkills, getSkill, getSkillFile, getBrandBrief, saveBrandBrief];

// src/mcp.ts
var SERVER_INFO = { name: "contentskills", version: "0.0.0" };
var INSTRUCTIONS = `ContentSkills makes short vertical videos (1080x1920) from a storyboard.

Before the first video in a conversation, read the playbooks "make-video" and "video-rules" with contentskills_get_skill: they hold the method (the visual plan, pacing, variety, the safe zone) that the checks below enforce.

How to work:
1. Choose a theme: contentskills_list_themes, then contentskills_get_theme for its rules and categories. The user may have their own themes; create one with contentskills_create_theme when they want a brand look.
2. Find what the theme offers with contentskills_list_library_items. A storyboard may only name pieces, effects, transitions, captions and sounds that exist there or in the "shared" collection.
3. Write the visual plan first (one beat per idea: what is said, the idea, the picture that explains it), then the storyboard.
4. Save with contentskills_create_project or contentskills_save_storyboard. Fix every problem it reports and save again.
5. Media from the user's computer (pictures, clips, a raw take) goes in with contentskills_create_upload_url. Nothing else touches their files.
6. To check the look before asking for approval, run contentskills_start_job with "stills" or "sketch" and look at the pictures it returns.
7. When the storyboard is valid, send the user the review link and stop. Only the user can approve a storyboard, in the web app. Never claim it is approved unless the tool result says so.
8. After the user has looked, read their notes with contentskills_list_notes, make each change, and answer each note with contentskills_update_note.
9. Read contentskills_get_settings before the first storyboard: it holds who the user is on screen and their style.
10. For writing (a brand brief, a post, hooks, repurposing), list the playbooks with contentskills_list_skills and follow the one that fits.
11. Once it is approved, contentskills_start_job with "make" renders the video. Follow it with contentskills_get_job until it finishes, then send the user to the project page to watch it.`;
var fail = (message) => ({
  isError: true,
  content: [{ type: "text", text: message }]
});
function createMcpServer(tools2, context, onError) {
  const server = new Server(SERVER_INFO, { capabilities: { tools: {}, prompts: {} }, instructions: INSTRUCTIONS });
  const byName = new Map(tools2.map((tool) => [tool.name, tool]));
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: tools2.map((tool) => ({
      name: tool.name,
      title: tool.title,
      description: tool.description,
      inputSchema: tool.input,
      annotations: {
        title: tool.title,
        readOnlyHint: tool.readOnly,
        destructiveHint: tool.destructive === true,
        openWorldHint: false
      }
    }))
  }));
  server.setRequestHandler(ListPromptsRequestSchema, async () => {
    const listed = await context.api.library.listSkills();
    if (!listed.ok) throw new Error(listed.error.message);
    return {
      prompts: listed.data.skills.map((skill) => ({
        name: skill.id,
        description: skill.description.slice(0, 300),
        arguments: skill.argumentHint ? [{ name: "request", description: skill.argumentHint, required: false }] : []
      }))
    };
  });
  server.setRequestHandler(GetPromptRequestSchema, async (request) => {
    const skill = await context.api.library.getSkill({ params: { id: request.params.name } });
    if (!skill.ok) throw new Error(skill.error.message);
    const asked = request.params.arguments?.request;
    return {
      description: skill.data.description,
      messages: [{ role: "user", content: { type: "text", text: `${prefaceFor(skill.data.kind, skill.data.id, skill.data.ported)}${skill.data.body}${asked ? `

The request: ${asked}` : ""}` } }]
    };
  });
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const tool = byName.get(request.params.name);
    if (!tool) return fail(`There is no tool named "${request.params.name}".`);
    const input = request.params.arguments ?? {};
    if (!Value.Check(tool.input, input)) {
      const problems = [...Value.Errors(tool.input, input)].slice(0, 5).map((issue) => `${issue.instancePath || "(input)"} ${issue.message}`);
      return fail(`The input for ${tool.name} is not valid: ${problems.join("; ")}`);
    }
    try {
      const output = await tool.run(input, context);
      return { content: [{ type: "text", text: JSON.stringify(output, null, 2) }] };
    } catch (error) {
      if (error instanceof ToolError) return fail(error.message);
      onError(error, tool.name);
      return fail(`${tool.name} failed unexpectedly. Try again.`);
    }
  });
  return server;
}

// src/server.ts
var API_KEY_PREFIX = "csk_";
var METADATA_PATH = "/.well-known/oauth-protected-resource";
function buildMcpHttpServer(options) {
  const app2 = Fastify({
    logger: {
      level: options.logLevel ?? "info",
      redact: ["req.headers.authorization"],
      ...options.isDev ? { transport: { target: "pino-pretty" } } : {}
    },
    trustProxy: true
  });
  const metadata = {
    resource: `${options.publicUrl}/mcp`,
    authorization_servers: [options.authorizationServer],
    bearer_methods_supported: ["header"],
    resource_name: "ContentSkills"
  };
  app2.get(METADATA_PATH, async () => metadata);
  app2.get(`${METADATA_PATH}/mcp`, async () => metadata);
  app2.get("/health", async () => ({ status: "ok" }));
  app2.post("/mcp", async (request, reply) => {
    const token = bearerToken(request.headers.authorization) ?? options.localToken ?? null;
    const api = createApiClient(ApiSpec, { baseUrl: options.apiUrl, getToken: () => token, fetch: options.fetch });
    let userId = null;
    if (token?.startsWith(API_KEY_PREFIX)) {
      const me2 = await api.me.get();
      if (me2.ok) userId = me2.data.id;
      else if (me2.status !== 401) {
        request.log.error({ status: me2.status, code: me2.error.code }, "could not check API key");
        return reply.status(503).send({ jsonrpc: "2.0", error: { code: -32002, message: "ContentSkills is unavailable. Try again shortly." }, id: null });
      }
    } else if (token) {
      const verified = await options.verifier.verify(token);
      if (verified.t === "ok") userId = verified.identity.userId;
    }
    if (!token || !userId) {
      const error = token ? ', error="invalid_token"' : "";
      return reply.status(401).header(
        "www-authenticate",
        `Bearer resource_metadata="${options.publicUrl}${METADATA_PATH}/mcp"${error}`
      ).send({
        jsonrpc: "2.0",
        error: { code: -32001, message: "Sign in to ContentSkills to use this server." },
        id: null
      });
    }
    const log = request.log.child({ userId });
    const server = createMcpServer(
      options.tools,
      { api, webUrl: options.webUrl.replace(/\/+$/, "") },
      (error, tool) => log.error({ err: error, tool }, "tool failed")
    );
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: void 0,
      enableJsonResponse: true
    });
    reply.hijack();
    reply.raw.on("close", () => {
      void transport.close();
      void server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(request.raw, reply.raw, request.body);
    return reply;
  });
  const notAllowed = { jsonrpc: "2.0", error: { code: -32e3, message: "Method not allowed." }, id: null };
  app2.get("/mcp", async (_request, reply) => reply.status(405).header("allow", "POST").send(notAllowed));
  app2.delete("/mcp", async (_request, reply) => reply.status(405).header("allow", "POST").send(notAllowed));
  return app2;
}

// src/tools/brand.tools.ts
import { Type as Type15 } from "typebox";
var PATHS = 'Paths are those of the personal-brand-os playbook: "weeks/<monday>/calendar.md", "weeks/<monday>/01-mon-ig-carousel/post.md" and its "slide-01.png", "style/active.json", "style/carousels/<slug>/style.json" and "instructions.md", "style/videos/<slug>/\u2026", "style/assets/avatar.png", "references/\u2026", "raw-videos/\u2026".';
var listFiles = defineTool({
  name: "contentskills_list_brand_files",
  title: "List the brand workspace",
  description: `Lists the files of the user\u2019s brand workspace (the Personal Brand OS folder), optionally under one folder. Each has a link to read it. ${PATHS}`,
  input: Type15.Object({ prefix: Type15.Optional(Type15.String({ description: 'A folder or file, for example "weeks/2026-11-30" or "style/carousels".' })) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.brand.listFiles({ query: input.prefix ? { prefix: input.prefix } : {} })).files.map(({ path, bytes, status, url }) => ({ path, bytes, status, url }))
});
var readFile = defineTool({
  name: "contentskills_read_brand_file",
  title: "Read a brand workspace file",
  description: "Reads one text file (.md or .json) of the brand workspace. The brand brief itself is read with contentskills_get_brand_brief.",
  input: Type15.Object({ path: Type15.String({ description: 'For example "weeks/2026-11-30/calendar.md".' }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.brand.readText({ query: { path: input.path } }))
});
var writeFile = defineTool({
  name: "contentskills_write_brand_file",
  title: "Write a brand workspace file",
  description: `Writes (or replaces) one text file (.md or .json) of the brand workspace: a week\u2019s calendar, a post, a style and its instructions, the active styles. ${PATHS} The user sees the result in their Brand Studio at once.`,
  input: Type15.Object({ path: Type15.String({ description: "Where the file goes, ending in .md or .json." }), text: Type15.String({ description: "The whole file." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const file = unwrap(await api.brand.writeText({ body: input }));
    return { path: file.path, bytes: file.bytes, next: "When the week or style is ready, call contentskills_open_brand_studio and give the user the link." };
  }
});
var upload = defineTool({
  name: "contentskills_create_brand_upload",
  title: "Upload a picture or clip to the brand workspace",
  description: 'Returns a link to send one picture or clip into the brand workspace: a carousel slide ("weeks/<monday>/<post>/slide-01.png"), a post\u2019s video ("\u2026/video.mp4"), a style\u2019s sample slide, the avatar, a reference or a raw clip. PUT the bytes to upload.url with upload.headers, then call contentskills_complete_brand_upload.',
  input: Type15.Object({ path: Type15.String({ description: "Where the file goes, ending in .png, .jpg, .jpeg, .webp, .mp4, .mov or .webm." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const { file, upload: target } = unwrap(await api.brand.createUpload({ body: input }));
    return { id: file.id, upload: target, next: "PUT the bytes, then call contentskills_complete_brand_upload with this id." };
  }
});
var completeUpload = defineTool({
  name: "contentskills_complete_brand_upload",
  title: "Confirm a brand workspace upload",
  description: "Confirms that a file sent to its upload link has arrived, so the Brand Studio shows it.",
  input: Type15.Object({ id: Type15.String({ description: "The id from contentskills_create_brand_upload." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const file = unwrap(await api.brand.completeUpload({ params: { id: input.id } }));
    return { path: file.path, status: file.status, bytes: file.bytes };
  }
});
var removeFiles = defineTool({
  name: "contentskills_delete_brand_files",
  title: "Delete brand workspace files",
  description: "Deletes one file of the brand workspace, or everything under a folder (a post, a week, a style). This cannot be undone: only when the user asked.",
  input: Type15.Object({ prefix: Type15.String({ description: 'The file or folder, for example "weeks/2026-11-30/03-wed-x-thread".' }) }, { additionalProperties: false }),
  readOnly: false,
  destructive: true,
  run: async (input, { api }) => unwrap(await api.brand.removeFiles({ query: { prefix: input.prefix } }))
});
var openStudio = defineTool({
  name: "contentskills_open_brand_studio",
  title: "Open the Brand Studio",
  description: 'Where the playbook says to open the Studio ("Open my studio", "Open my board", "Open my carousel styles", "Open my video styles"; node \u2026/open-viewer.mjs): returns the page of the web app that shows the live 3-tab Brand Studio. Give the user this link.',
  input: Type15.Object({ tab: Type15.Optional(Type15.Union([Type15.Literal("week"), Type15.Literal("carousels"), Type15.Literal("videos")], { description: "Which board to open on. Default: week." })) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { webUrl }) => ({ url: `${webUrl}/studio${input.tab ? `#${input.tab}` : ""}`, next: "Give the user this link. It reads the workspace live: no rebuild is needed after a change." })
});
var renderCarousel = defineTool({
  name: "contentskills_render_carousel",
  title: "Render a carousel",
  description: 'Where the playbook runs "node \u2026/render-carousel.mjs --style \u2026 --slides \u2026 --out \u2026": draws a carousel\u2019s slides on the service, from a style.json and a slides.json already written to the brand workspace, into a post folder as slide-01.png, slide-02.png \u2026 (replacing the slides there). Returns a job id; poll contentskills_get_carousel_job until it has succeeded.',
  input: Type15.Object(
    {
      style: Type15.String({ description: 'The style file, for example "style/carousels/warm-paper/style.json".' }),
      slides: Type15.String({ description: 'The slides file, for example "weeks/2026-11-30/01-mon-ig-carousel/_src/slides.json".' }),
      out: Type15.String({ description: 'The post folder the PNGs go to, for example "weeks/2026-11-30/01-mon-ig-carousel".' })
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async (input, { api }) => {
    const job = unwrap(await api.brand.renderCarousel({ body: input }));
    return { jobId: job.id, status: job.status, next: 'Call contentskills_get_carousel_job with this id every few seconds until status is "succeeded" or "failed".' };
  }
});
var carouselJob = defineTool({
  name: "contentskills_get_carousel_job",
  title: "Check a carousel render",
  description: "How a carousel render is going. When it has succeeded, lists the slides with links to look at each one: look at them before telling the user they are ready.",
  input: Type15.Object({ jobId: Type15.String({ description: "The id from contentskills_render_carousel." }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api, webUrl }) => {
    const job = unwrap(await api.brand.carouselJob({ params: { id: input.jobId } }));
    return {
      status: job.status,
      step: job.step,
      error: job.error,
      slides: job.slides.map(({ path, url }) => ({ path, url })),
      ...job.status === "succeeded" ? { next: `Look at the slides, then give the user their board: ${webUrl}/studio` } : job.status === "failed" ? { next: "Fix what the error names in style.json or slides.json, write the file again and render again." } : {}
    };
  }
});
var setDefaultStyle = defineTool({
  name: "contentskills_set_default_style",
  title: "Set the default carousel or video style",
  description: 'What "Set as default" does in the Brand Studio: makes a carousel style or a video style the default (style/active.json). A default video style also becomes the user\u2019s style profile for videos, with their name and handle from the brand brief where they have none yet. Only when the user chose it.',
  input: Type15.Object({ kind: Type15.Union([Type15.Literal("carousel"), Type15.Literal("video")]), id: Type15.String({ description: "The style\u2019s id: a saved style\u2019s folder name, a starter carousel style, or a theme." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.brand.setDefault({ body: input }))
});
var getStudio = defineTool({
  name: "contentskills_get_brand_studio",
  title: "Read the Brand Studio",
  description: "The Brand Studio as the user sees it: the weeks and their posts (with which have slides or a video), the saved and starter carousel styles, the video styles, and which are the defaults.",
  input: Type15.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => {
    const studio = unwrap(await api.brand.studioData());
    return {
      brand: studio.brand,
      active: studio.active,
      weeks: studio.weeks.map((week) => ({ id: week.id, label: week.label, posts: week.posts.map(({ folder, title, dateLabel, platform, format, status, slides, video }) => ({ folder, title, dateLabel, platform, format, status, slides: slides.length, video: Boolean(video) })) })),
      carouselStyles: [...studio.carouselStyles.custom.map(({ id, label, isDefault }) => ({ id, label, isDefault })), ...studio.carouselStyles.builtin.map(({ id, label, isDefault }) => ({ id, label, isDefault, starter: true }))],
      videoStyles: [...studio.videoStyles.custom.map(({ id, label, baseTheme, isDefault }) => ({ id, label, baseTheme, isDefault })), ...studio.videoStyles.themes.map(({ id, label, isDefault, isCustomized }) => ({ id, label, isDefault, theme: true, isCustomized }))]
    };
  }
});
var copyFromProject = defineTool({
  name: "contentskills_copy_to_brand",
  title: "Copy a project file into the brand workspace",
  description: 'Copies a file of a video project into the brand workspace, on the service: the finished video into a post\u2019s folder ("weeks/<monday>/<post>/video.mp4"), or a still as a picture. Where the playbook copies projects/<name>/out/cut.mp4 into the post folder.',
  input: Type15.Object(
    {
      project: Type15.String({ description: "The project\u2019s name." }),
      file: Type15.String({ description: 'The file in the project, for example "out/cut.mp4" or "out/final.mp4".' }),
      to: Type15.String({ description: 'Where it goes in the brand workspace, for example "weeks/2026-11-30/06-sat-tiktok-video/video.mp4".' })
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async (input, { api }) => {
    const file = unwrap(await api.brand.copyFromProject({ body: input }));
    return { path: file.path, bytes: file.bytes };
  }
});
var copyToProject = defineTool({
  name: "contentskills_copy_from_brand",
  title: "Copy a brand workspace file into a project",
  description: 'Copies a picture or clip of the brand workspace into a video project, on the service, so it can be edited there: a raw clip the user added ("raw-videos/take.mp4") becomes the project\u2019s "raw/take.mp4" for a "cut" job; a reference or a picture becomes "assets/\u2026".',
  input: Type15.Object(
    {
      file: Type15.String({ description: 'The file in the brand workspace, for example "raw-videos/take.mp4".' }),
      project: Type15.String({ description: "The project\u2019s name (create it first with contentskills_create_project)." }),
      to: Type15.String({ description: 'Where it goes in the project: under "raw/" for a take to cut, or "assets/".' })
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.brand.copyToProject({ body: input }))
});
var brandTools = [copyToProject, getStudio, setDefaultStyle, copyFromProject, renderCarousel, carouselJob, listFiles, readFile, writeFile, upload, completeUpload, removeFiles, openStudio];

// src/tools/library.tools.ts
import { Type as Type16 } from "typebox";
var slug = Type16.String({
  description: 'Theme id as a storyboard writes it in "theme", for example "glass", "ui/claude" or "shared".'
});
var manifest = {
  ...ThemeManifest,
  description: 'The settings this theme changes from its parent; anything left out is inherited. colors: named hex colours. look: surface, ink, dim, line, accent, accent2 (hex), head, body, mono (font names), headWeight (100-900), card, radius. frame: background, headingColor (hex), headingFont. pieceFonts: entries like 800 20px "Inter Tight". fonts: the theme\u2019s font roles where it names them, for example {"head": "Sora"}.'
};
var listThemes = defineTool({
  name: "contentskills_list_themes",
  title: "List themes",
  description: 'Lists every theme a video can use: built-in themes, UI kits (ui/\u2026), the "shared" collection of pieces, effects and sounds every theme can use, and the user\u2019s own themes. Each entry gives its id, a summary of the look and how many items each category holds. Call this before choosing a theme.',
  input: Type16.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => {
    const { themes } = unwrap(await api.library.listThemes());
    return themes.map((theme) => ({
      slug: theme.slug,
      kind: theme.kind,
      source: theme.source,
      title: theme.title,
      extends: theme.extends,
      recolorable: theme.recolorable,
      summary: theme.summary,
      categories: Object.fromEntries(theme.categories.map((category) => [category.id, category.count]))
    }));
  }
});
var getTheme = defineTool({
  name: "contentskills_get_theme",
  title: "Get a theme",
  description: "Returns one theme: its palette, type and frame settings, its composing rules when it has them, and its categories with how to use each in a storyboard. Read this before writing a storyboard in the theme.",
  input: Type16.Object({ slug }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.library.getTheme({ params: { slug: input.slug } }))
});
var listItems = defineTool({
  name: "contentskills_list_library_items",
  title: "List the items in a theme category",
  description: "Lists the items in one category of a theme (overlays, text, effects, transitions, fonts, captions, d3, three, lottie, scenes, panels, hud, sfx, signature, voiceover \u2026): each with the name a storyboard uses for it, what it does and the props it takes. Use search to narrow a long category.",
  input: Type16.Object(
    {
      slug,
      category: Type16.String({ description: 'Category id from contentskills_get_theme, for example "overlays" or "sfx".' }),
      search: Type16.Optional(Type16.String({ description: "Only items whose name, group or description contains this text." }))
    },
    { additionalProperties: false }
  ),
  readOnly: true,
  run: async (input, { api }) => {
    const { category, items } = unwrap(
      await api.library.listItems({
        params: { slug: input.slug, category: input.category },
        query: input.search ? { search: input.search } : {}
      })
    );
    return {
      category: { id: category.id, usage: category.usage, groups: category.groups, count: category.count },
      // The name a storyboard uses: the piece ref where there is one, otherwise the id.
      items: items.map((item) => ({
        use: item.ref ?? item.id,
        name: item.name,
        group: item.group,
        description: item.description,
        ...item.extra ? { extra: item.extra } : {}
      }))
    };
  }
});
var createTheme = defineTool({
  name: "contentskills_create_theme",
  title: "Create a custom theme",
  description: 'Creates the user\u2019s own theme on top of a built-in theme. It keeps every piece, effect and transition of the parent and changes only the palette, type and frame given here. Use it for a brand look, then write the new id in a storyboard\u2019s "theme". Build on a theme whose "recolorable" is true (see contentskills_list_themes) when the user wants their colours on the theme\u2019s own pieces; on the others only shared pieces, fonts and the frame change.',
  input: Type16.Object(
    {
      slug: Type16.String({ description: 'New id: 2 to 40 lowercase letters, digits and hyphens, for example "acme-brand".' }),
      extends: Type16.String({ description: 'Id of the built-in theme to build on, for example "glass". For a theme made from scratch, "blank": an empty theme with plain colours, a small kit and no pieces, which you then give everything (colours, fonts, a kit, caption styles, pieces, effects, transitions).' }),
      title: Type16.String({ description: "Name shown in the app." }),
      summary: Type16.Optional(Type16.String({ description: "One or two sentences on the look." })),
      manifest: Type16.Optional(manifest)
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.library.createTheme({ body: input }))
});
var updateTheme = defineTool({
  name: "contentskills_update_theme",
  title: "Update a custom theme",
  description: "Changes one of the user\u2019s own themes. When manifest is given it replaces the theme\u2019s own settings as a whole, so send every setting the theme should keep. Built-in themes cannot be changed.",
  input: Type16.Object(
    {
      slug,
      title: Type16.Optional(Type16.String()),
      summary: Type16.Optional(Type16.Union([Type16.String(), Type16.Null()])),
      manifest: Type16.Optional(manifest)
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, ...body }, { api }) => unwrap(await api.library.updateTheme({ params: { slug: themeSlug }, body }))
});
var deleteTheme = defineTool({
  name: "contentskills_delete_theme",
  title: "Delete a custom theme",
  description: "Permanently deletes one of the user\u2019s own themes. Ask the user before calling this.",
  input: Type16.Object({ slug }, { additionalProperties: false }),
  readOnly: false,
  destructive: true,
  run: async (input, { api }) => unwrap(await api.library.deleteTheme({ params: { slug: input.slug } }))
});
var addThemeFile = defineTool({
  name: "contentskills_add_theme_file",
  title: "Add a font or piece to a custom theme",
  description: 'Adds a font file (.ttf, .otf, .woff2) to one of the user\u2019s own themes, so its family can be named in the theme\u2019s look and pieceFonts. Where the service allows it, also adds a piece: a .js file following the piece contract (export meta, defaults, mount(el, props) returning {seek(t)}, with seek pure in t), which a storyboard then names as "<category>/<itemId>". Returns an upload link: PUT the file\u2019s bytes to it, then call contentskills_complete_theme_file.',
  input: Type16.Object(
    {
      slug,
      kind: Type16.Union([Type16.Literal("font"), Type16.Literal("piece"), Type16.Literal("art")], { description: '"art": a painted picture the theme\u2019s pieces show (.png, .jpg or .webp); a piece loads it from "art/<fileName>" in the theme\u2019s folder.' }),
      itemId: Type16.String({ description: "Id for the item: lowercase letters, digits and hyphens." }),
      name: Type16.String({ description: "A font\u2019s family name exactly as CSS will name it, or a piece\u2019s display name." }),
      fileName: Type16.String({ description: 'The file\u2019s name, for example "Sora-Variable.ttf" or "my-card.js".' }),
      category: Type16.Optional(Type16.String({ description: "For a piece: overlays, text, d3, three, scenes, panels or hud." })),
      description: Type16.Optional(Type16.String({ description: "For a piece: what it shows and the props it takes." })),
      weights: Type16.Optional(Type16.Array(Type16.Integer(), { description: "For a font: its weight, or lowest and highest for a variable font, for example [100, 900]." }))
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, ...body }, { api }) => {
    const { file, upload: upload2 } = unwrap(await api.library.addThemeFile({ params: { slug: themeSlug }, body }));
    return { fileId: file.id, upload: upload2, next: "PUT the file to upload.url with upload.headers, then call contentskills_complete_theme_file with this fileId." };
  }
});
var completeThemeFile = defineTool({
  name: "contentskills_complete_theme_file",
  title: "Confirm a theme file upload",
  description: "Confirms that a font or piece sent to its upload link has arrived, making it part of the theme.",
  input: Type16.Object({ slug, fileId: Type16.String() }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.library.completeThemeFile({ params: { slug: input.slug, id: input.fileId } }))
});
var savePiece = defineTool({
  name: "contentskills_save_piece",
  title: "Write a piece for a custom theme",
  description: 'Adds or replaces a piece you wrote, in one of the user\u2019s own themes: one graphic a storyboard can show, named "<category>/<itemId>". A piece is one ES module, drawn at 1080x1920: `export const meta = {duration}` (seconds); optional `export const defaults = {...}` with everything a storyboard may override (all text, data, colours, positions); `export function mount(el, props)` builds DOM/SVG/canvas inside el and returns `{seek(t)}`. seek(t) must be a pure function of t (seconds): set every animated value from t, never from timers, requestAnimationFrame or Math.random, because frames are drawn out of order. It may import the theme\u2019s kit (`../../kit.js`) and the shared vendor libraries (d3, three, lottie) the way the theme\u2019s own pieces do: read one first with the skill "building-a-theme". Keep text inside the safe zone (x 35-1045, y 220-1470). Then use it in a storyboard and draw stills to see it.',
  input: Type16.Object(
    {
      slug,
      category: Type16.String({ description: "overlays (see-through, over footage), text, d3, three, scenes (full-frame, for faceless shots), panels or hud." }),
      itemId: Type16.String({ description: 'Id: lowercase letters, digits and hyphens, for example "price-card".' }),
      name: Type16.String({ description: "Display name." }),
      description: Type16.String({ description: "What it shows and the props it takes; other agents choose pieces by this." }),
      code: Type16.String({ description: "The whole module source." })
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, ...body }, { api }) => {
    const file = unwrap(await api.library.saveThemeCode({ params: { slug: themeSlug }, body: { kind: "piece", ...body } }));
    return { saved: `${file.category}/${file.itemId}`, bytes: file.bytes, next: 'Use it in a storyboard whose theme is this one, then run a "stills" job and look at the picture.' };
  }
});
var saveShader = defineTool({
  name: "contentskills_save_shader",
  title: "Write a shader transition for a custom theme",
  description: 'Adds or replaces a transition you wrote in GLSL, in one of the user\u2019s own themes. A storyboard then names it like any transition: {"transition": {"name": "<itemId>", "seconds": 0.4}} on a shot, or in a footage storyboard\u2019s "transitions". Write only `vec3 transition(vec2 uv) { \u2026 }` and any helper functions before it (GLSL 3.30; no #version, no main). It returns the colour of pixel uv (0..1, origin bottom-left) and must be a pure function of its inputs. Available: `progress` (0 = the outgoing frame, 1 = the incoming), `resolution` (pixels), `ratio` (width/height), `seed`; `getA(uv)` and `getB(uv)` (the two frames, edges clamp); `inside(uv)` (1 inside the frame); `ease(x)`, `bell(x)` (0 at both ends, 1 in the middle), `luma(c)`, `hash(cell)`, `hash2(cell)`, `vnoise(p)`, `PI`; and the parent theme\u2019s own helpers and colour constants. It must return getA at progress 0 and getB at progress 1. Keep loops short and bounded: a shader that takes too long fails the job.',
  input: Type16.Object(
    {
      slug,
      itemId: Type16.String({ description: 'Id: lowercase letters, digits and underscores, for example "ink_wipe".' }),
      name: Type16.String({ description: "Display name." }),
      description: Type16.String({ description: "What the transition looks like." }),
      code: Type16.String({ description: "The GLSL source." })
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, ...body }, { api }) => {
    const file = unwrap(await api.library.saveThemeCode({ params: { slug: themeSlug }, body: { kind: "shader", ...body } }));
    return { saved: file.itemId, bytes: file.bytes, next: "Name it as a shot\u2019s transition in a storyboard whose theme is this one. A shader is compiled when the video is made; a compile error fails that job with the message." };
  }
});
var listMusic = defineTool({
  name: "contentskills_list_music",
  title: "List the user\u2019s music beds",
  description: 'Lists the user\u2019s own music beds (none ship with the library). Put one under the voice with "music": {"name": "<slug>", "start": <beatAt>, "gain": -12, "duck": 7} in the storyboard: start = seconds into the track, gain = dB against the speaking level, duck = dB it dips during speech.',
  input: Type16.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.music.list()).beds.map(({ slug: id, name: name4, beatAt, seconds, mood, status }) => ({ slug: id, name: name4, beatAt, seconds, mood, status }))
});
var addMusic = defineTool({
  name: "contentskills_add_music",
  title: "Add a music bed",
  description: "Adds a track the user has the right to use as a music bed. Returns an upload link: PUT the file\u2019s bytes to it with the given headers, then call contentskills_complete_music. Only add a file the user gave you for this.",
  input: Type16.Object(
    {
      slug: Type16.String({ description: "Id a storyboard will name: lowercase letters, digits, hyphens or underscores." }),
      name: Type16.String({ description: "Display name." }),
      fileName: Type16.String({ description: "The file\u2019s name: .mp3, .wav or .m4a." }),
      beatAt: Type16.Optional(Type16.Number({ description: "Seconds into the track where its main beat lands." })),
      seconds: Type16.Optional(Type16.Number({ description: "Length of the track in seconds." })),
      mood: Type16.Optional(Type16.String({ description: "A few words on its mood, for choosing between beds." }))
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async (input, { api }) => {
    const { bed, upload: upload2 } = unwrap(await api.music.add({ body: input }));
    return { id: bed.id, upload: upload2, next: "PUT the file to upload.url with upload.headers, then call contentskills_complete_music with this id." };
  }
});
var completeMusic = defineTool({
  name: "contentskills_complete_music",
  title: "Confirm a music bed upload",
  description: "Confirms that a music bed sent to its upload link has arrived, making it usable in storyboards.",
  input: Type16.Object({ id: Type16.String({ description: "The id from contentskills_add_music." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const bed = unwrap(await api.music.complete({ params: { id: input.id } }));
    return { slug: bed.slug, status: bed.status, use: `"music": {"name": "${bed.slug}"}` };
  }
});
var saveLottie = defineTool({
  name: "contentskills_save_lottie",
  title: "Add a Lottie animation to a custom theme",
  description: 'Adds or replaces a Lottie animation in one of the user\u2019s own themes (a theme folder\u2019s lottie/animations/<id>.json). A storyboard names it as a piece: {"piece": "lottie/<itemId>"}. The JSON needs "fr", "ip", "op" and "layers"; "meta": {"loop": true} marks a seamless loop and "meta": {"background": "#\u2026"} gives it a ground.',
  input: Type16.Object(
    { slug, itemId: Type16.String({ description: "Id: lowercase letters, digits and hyphens." }), name: Type16.String({ description: "Display name." }), description: Type16.Optional(Type16.String()), code: Type16.String({ description: "The animation, as JSON text (up to 600 KB)." }) },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, ...body }, { api }) => {
    const file = unwrap(await api.library.saveThemeCode({ params: { slug: themeSlug }, body: { kind: "lottie", ...body } }));
    return { saved: `lottie/${file.itemId}`, bytes: file.bytes };
  }
});
var saveThemeKit = defineTool({
  name: "contentskills_save_theme_kit",
  title: "Give a custom theme its own kit or caption styles",
  description: 'Replaces, in one of the user\u2019s own themes, either its kit ("kit": the theme\u2019s kit.js, which its pieces import as "../../kit.js": colours, type and drawing helpers) or its caption styles ("captions": captions/styles.js, which must `export const styles = [{id, name, font, description, css, \u2026}]`). The parent theme\u2019s file is used until one is saved. Write the whole file: the parent\u2019s own pieces import the kit too, so keep every name they use (read the playbook building-a-theme first). A storyboard picks a caption style by its id: "captions": "<id>".',
  input: Type16.Object(
    { slug, kind: Type16.Union([Type16.Literal("kit"), Type16.Literal("captions")]), code: Type16.String({ description: "The whole JavaScript module (up to 300 KB)." }) },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, kind, code }, { api }) => {
    const file = unwrap(await api.library.saveThemeCode({ params: { slug: themeSlug }, body: { kind, itemId: kind === "kit" ? "kit" : "styles", name: kind === "kit" ? "Kit" : "Caption styles", code } }));
    return { saved: file.kind, bytes: file.bytes, next: 'Draw a scene that uses it (contentskills_start_job kind "stills" or "frames") and look at the result.' };
  }
});
var saveThemePython = defineTool({
  name: "contentskills_save_theme_python",
  title: "Give a custom theme its own Python effects or transitions file",
  description: 'Saves, in one of the user\u2019s own themes, the Python file a built-in theme folder has: "effects" is effects/theme_effects.py, which defines EFFECTS = {"name": fn(img, progress, amount, frame, seed) -> img} (BGR uint8, amount 0..1, pure in its arguments: seed any noise from (seed, frame)); "transitions" is transitions/theme_transitions.py, which defines PALETTE (the theme\u2019s backdrop, edge and glow colours for the shared transitions) and, for transitions of its own, PIXEL = {"name": fragment GLSL} and VERTEX = {"name": mesh spec}. Write the whole file: it takes the place of the parent theme\u2019s. Read the parent\u2019s first with contentskills_read_library_file ("themes/<parent>/effects/theme_effects.py") and the engine\u2019s contract in "_shared/effects_engine.py" or "_shared/shader_transitions.py". List every name the file defines in "items": a storyboard may then use them ({"look": {"name": "<id>"}}, an effect in a shot, a transition by name), and the checker knows them. Python runs on the machine that makes the video, so this works when ContentSkills runs on the user\u2019s own computer; a shared service refuses it and says so. For a transition that is only a fragment shader, contentskills_save_shader works everywhere.',
  input: Type16.Object(
    {
      slug,
      kind: Type16.Union([Type16.Literal("effects"), Type16.Literal("transitions")]),
      code: Type16.String({ description: "The whole Python file (up to 300 KB)." }),
      items: Type16.Array(
        Type16.Object(
          { id: Type16.String({ description: "The name as a storyboard writes it: lowercase letters, digits and underscores." }), name: Type16.Optional(Type16.String()), description: Type16.Optional(Type16.String()) },
          { additionalProperties: false }
        ),
        { description: "Every effect or transition the file defines. May be empty for a transitions file that only sets PALETTE." }
      )
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, kind, code, items }, { api }) => {
    const file = unwrap(
      await api.library.saveThemeCode({ params: { slug: themeSlug }, body: { kind, itemId: kind === "effects" ? "theme_effects" : "theme_transitions", name: kind === "effects" ? "Effects (Python)" : "Transitions (Python)", code, items } })
    );
    return {
      saved: file.kind,
      bytes: file.bytes,
      names: items.map((item) => item.id),
      next: 'Use one in a storyboard of a project in this theme and make a draft (contentskills_start_job kind "make" with "draft": true, or "frames" for a few frames): a Python error shows in the job\u2019s log.'
    };
  }
});
var readSource = defineTool({
  name: "contentskills_read_library_file",
  title: "Read a source file of the built-in library",
  description: 'Reads one source file of the built-in library, as you would open it in the open-source repo before writing a piece: a theme\u2019s kit ("themes/<theme>/kit.js"), one of its pieces ("themes/<theme>/<category>/pieces/<id>.js"), its caption styles ("themes/<theme>/captions/styles.js"), its rules ("themes/<theme>/RULES.md"), a shared piece ("_shared/common/overlays/pieces/<id>.js") or helper ("_shared/\u2026"). Read the parent theme\u2019s kit and a piece like yours before saving a piece, a kit or caption styles of your own.',
  input: Type16.Object({ path: Type16.String({ description: "The path inside the library." }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.library.readSource({ query: { path: input.path } }))
});
var listThemeFiles = defineTool({
  name: "contentskills_list_theme_files",
  title: "List what a custom theme holds",
  description: "Lists the files of one of the user\u2019s own themes: its fonts, pieces, shaders, animations, art, and whether it has a kit or caption styles of its own. Each has an id for contentskills_get_theme_code and contentskills_delete_theme_file.",
  input: Type16.Object({ slug }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.library.listThemeFiles({ params: { slug: input.slug } })).files.map(({ id, kind, category, itemId, name: name4, bytes, status }) => ({ id, kind, category, itemId, name: name4, bytes, status }))
});
var getThemeCode = defineTool({
  name: "contentskills_get_theme_code",
  title: "Read back code saved in a custom theme",
  description: "The source of a piece, shader, kit, caption styles or animation saved in one of the user\u2019s own themes, to change it and save it again.",
  input: Type16.Object({ slug, id: Type16.String({ description: "The file\u2019s id, from contentskills_list_theme_files." }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => {
    const { file, code } = unwrap(await api.library.readThemeCode({ params: { slug: input.slug, id: input.id } }));
    return { kind: file.kind, category: file.category, itemId: file.itemId, name: file.name, code };
  }
});
var deleteThemeFile = defineTool({
  name: "contentskills_delete_theme_file",
  title: "Remove a file from a custom theme",
  description: "Removes one file from one of the user\u2019s own themes (a font, piece, shader, animation, picture, or its own kit or caption styles, after which the parent theme\u2019s are used again). A storyboard that names a removed piece stops passing the check.",
  input: Type16.Object({ slug, id: Type16.String({ description: "The file\u2019s id, from contentskills_list_theme_files." }) }, { additionalProperties: false }),
  readOnly: false,
  destructive: true,
  run: async (input, { api }) => unwrap(await api.library.deleteThemeFile({ params: { slug: input.slug, id: input.id } }))
});
var libraryTools = [readSource, saveThemePython, listThemeFiles, getThemeCode, deleteThemeFile, listMusic, addMusic, completeMusic, listThemes, getTheme, listItems, createTheme, updateTheme, deleteTheme, addThemeFile, completeThemeFile, savePiece, saveShader, saveLottie, saveThemeKit];

// src/tools/project.tools.ts
import { Type as Type17 } from "typebox";
var name = Type17.String({
  description: 'Project name: lowercase letters, digits and hyphens, for example "claude-edits".'
});
var storyboard = Type17.Record(Type17.String(), Type17.Unknown(), {
  description: 'The whole storyboard as JSON. A shot storyboard has "title", "theme" and "shots"; a footage storyboard has "footage", "overlays", "layouts" and so on. Pieces, effects, transitions, captions and sounds must exist in the theme: look them up with contentskills_list_library_items.'
});
var plan = Type17.Record(Type17.String(), Type17.Unknown(), {
  description: 'The visual plan, written before the storyboard: {"beats": [{"at", "said", "idea", "visual", "kind": talk|text|ui|diagram|chart|object|demo|footage, "piece"}]}.'
});
function report(project, context) {
  const reviewUrl = `${context.webUrl}/projects/${project.name}`;
  const { problems, summary } = project.check;
  let next;
  if (problems.length > 0) {
    next = `Fix the ${problems.length} problem(s) listed in "problems" and save the storyboard again.`;
  } else if (!project.approval.approved) {
    next = `The storyboard is valid but not approved. Send the user this link with a short beat-by-beat summary, then stop and wait: ${reviewUrl} . Only the user can approve, on that page; you cannot approve for them.`;
  } else {
    next = 'The storyboard is valid and approved. Make the video with contentskills_start_job, kind "make".';
  }
  return {
    name: project.name,
    title: project.title,
    kind: project.kind,
    theme: project.theme,
    revision: project.revision,
    approval: project.approval.state,
    problems,
    runningOrder: summary,
    reviewUrl,
    next
  };
}
var listProjects = defineTool({
  name: "contentskills_list_projects",
  title: "List projects",
  description: "Lists the user\u2019s video projects, most recently changed first, with each one\u2019s theme, revision and approval state.",
  input: Type17.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.projects.list()).projects.map((project) => ({
    name: project.name,
    title: project.title,
    kind: project.kind,
    theme: project.theme,
    revision: project.revision,
    approval: project.approval.state,
    updatedAt: project.updatedAt
  }))
});
var createProject = defineTool({
  name: "contentskills_create_project",
  title: "Create a project",
  description: "Starts a new video project, optionally with its first storyboard and plan. Returns the check result: any problems to fix, or the running order when the storyboard is valid.",
  input: Type17.Object({ name, storyboard: Type17.Optional(storyboard), plan: Type17.Optional(plan) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, context) => report(unwrap(await context.api.projects.create({ body: { ...input, source: "mcp" } })), context)
});
var getProject = defineTool({
  name: "contentskills_get_project",
  title: "Get a project",
  description: "Returns a project\u2019s current storyboard and plan, its revision, the check result and whether the user has approved it. Read this before editing a storyboard, and pass its revision when saving.",
  input: Type17.Object({ name }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, context) => {
    const project = unwrap(await context.api.projects.get({ params: { name: input.name } }));
    return { ...report(project, context), storyboard: project.storyboard, plan: project.plan };
  }
});
var saveStoryboard = defineTool({
  name: "contentskills_save_storyboard",
  title: "Save a storyboard",
  description: 'Replaces a project\u2019s storyboard (and its plan, when given) and checks it. The save always happens; "problems" lists what must be fixed before the user can approve. Editing a storyboard before the first video withdraws an earlier approval. Pass expectedRevision from contentskills_get_project so a change the user made meanwhile is not overwritten.',
  input: Type17.Object(
    {
      name,
      storyboard,
      plan: Type17.Optional(plan),
      expectedRevision: Type17.Optional(Type17.Integer({ description: "The revision your edit is based on." }))
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ name: projectName, ...body }, context) => report(unwrap(await context.api.projects.saveStoryboard({ params: { name: projectName }, body: { ...body, source: "mcp" } })), context)
});
var deleteProject = defineTool({
  name: "contentskills_delete_project",
  title: "Delete a project",
  description: "Permanently deletes a project with its storyboard and history. Ask the user before calling this.",
  input: Type17.Object({ name }, { additionalProperties: false }),
  readOnly: false,
  destructive: true,
  run: async (input, { api }) => unwrap(await api.projects.delete({ params: { name: input.name } }))
});
var updateProject = defineTool({
  name: "contentskills_update_project",
  title: "Rename or archive a project",
  description: "Renames a project, or puts it away (archived: true) so it leaves the user\u2019s list of videos without being deleted, or brings it back (archived: false). Only when the user asked.",
  input: Type17.Object({ name, newName: Type17.Optional(Type17.String({ description: "The new name: lowercase letters, digits and hyphens." })), archived: Type17.Optional(Type17.Boolean()) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const project = unwrap(await api.projects.update({ params: { name: input.name }, body: { ...input.newName ? { name: input.newName } : {}, ...input.archived === void 0 ? {} : { archived: input.archived } } }));
    return { name: project.name, archived: Boolean(project.archivedAt) };
  }
});
var duplicateProject = defineTool({
  name: "contentskills_duplicate_project",
  title: "Copy a project",
  description: "Starts a new project from a copy of another: its storyboard, plan and uploaded files, without its videos, notes or approval. For a variation of a video, or a second take on one.",
  input: Type17.Object({ name, newName: Type17.String({ description: "Name of the copy: lowercase letters, digits and hyphens." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const project = unwrap(await api.projects.duplicate({ params: { name: input.name }, body: { name: input.newName } }));
    return { name: project.name, revision: project.revision, problems: project.check.problems };
  }
});
var projectTools = [listProjects, createProject, getProject, saveStoryboard, updateProject, duplicateProject, deleteProject];

// src/tools/render.tools.ts
import { Type as Type18 } from "typebox";
var name2 = Type18.String({ description: "Project name." });
function jobReport(job, context) {
  const running = job.status === "queued" || job.status === "running";
  let next;
  if (running) next = "Still working. Call contentskills_get_job again in about 20 seconds.";
  else if (job.status === "failed") next = 'It failed. Read "error", fix the storyboard, save it and start the job again.';
  else if (job.kind === "make") next = `The video is made. Send the user to ${context.webUrl}/projects/${job.project} to watch it.`;
  else next = "Done. Look at the outputs before going on.";
  return {
    jobId: job.id,
    project: job.project,
    kind: job.kind,
    status: job.status,
    step: job.step,
    error: job.error,
    // Links expire after an hour; fetch the job again for fresh ones.
    outputs: job.outputs.map((file) => ({ path: file.path, url: file.url, contentType: file.contentType, bytes: file.bytes })),
    // The log is the answer for a failed job, and for a cut that only lists what it would remove.
    ...job.status === "failed" || job.kind === "cut" || job.kind === "pace" || job.kind === "qa" || job.kind === "transcribe" || job.kind === "voice" ? { log: job.log?.slice(-6e3) ?? null } : {},
    next
  };
}
var createUploadUrl = defineTool({
  name: "contentskills_create_upload_url",
  title: "Get a link to upload a file",
  description: 'Returns a link for sending one media file from this computer into a project. Send the file\u2019s bytes with an HTTP PUT to "url" with the given "headers" (for example: curl -X PUT -H "content-type: image/jpeg" --data-binary @photo.jpg "<url>"), then call contentskills_complete_upload. A storyboard refers to the uploaded file as "projects/<project>/<path>".',
  input: Type18.Object(
    {
      name: name2,
      path: Type18.String({ description: 'Where it goes in the project: "assets/<file>" for pictures and clips, "raw/<file>" for a raw take to cut, "voice/<file>" for a recorded voiceover.' }),
      contentType: Type18.String({ description: 'The file\u2019s media type, for example "image/jpeg" or "video/mp4".' })
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ name: project, ...body }, { api }) => {
    const { file, upload: upload2 } = unwrap(await api.files.createUpload({ params: { name: project }, body }));
    return { fileId: file.id, path: file.path, upload: upload2, next: "PUT the file to upload.url with upload.headers, then call contentskills_complete_upload with this fileId." };
  }
});
var completeUpload2 = defineTool({
  name: "contentskills_complete_upload",
  title: "Confirm an upload",
  description: "Confirms that a file sent to an upload link has arrived, making it usable in storyboards and jobs.",
  input: Type18.Object({ name: name2, fileId: Type18.String({ description: "The fileId from contentskills_create_upload_url." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const file = unwrap(await api.files.completeUpload({ params: { name: input.name, id: input.fileId } }));
    return { path: file.path, bytes: file.bytes, status: file.status, use: `projects/${input.name}/${file.path}` };
  }
});
var listFiles2 = defineTool({
  name: "contentskills_list_files",
  title: "List a project\u2019s files",
  description: "Lists the files in a project: what was uploaded and what jobs have made (stills in out/review/, the video at out/cut.mp4, the quality sheet at out/qa.png), each with a link to read it.",
  input: Type18.Object({ name: name2, prefix: Type18.Optional(Type18.String({ description: 'Only paths starting with this, for example "out/review/".' })) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.files.list({ params: { name: input.name }, query: input.prefix ? { prefix: input.prefix } : {} })).files.map((file) => ({
    path: file.path,
    role: file.role,
    status: file.status,
    bytes: file.bytes,
    url: file.url
  }))
});
var startJob = defineTool({
  name: "contentskills_start_job",
  title: "Start a render job",
  description: 'Starts work on a project and returns at once with a jobId; follow it with contentskills_get_job. Kinds: "stills" draws one picture per shot, to check the look (no approval needed). "sketch" draws the whole storyboard on one sheet (no approval needed). "make" renders the video; it is refused until the user has approved the storyboard in the web app. "cut" cleans an uploaded raw take (needs "raw"). "footage" prepares a cut take for a talking-head storyboard and writes a starter storyboard. On a finished talking-head video: "patch" re-makes one section after you changed only that section\u2019s storyboard entries (needs "section"), "undo" takes a patch back, "trim" removes stretches (needs "cuts"). "combine" is only the combining step of a make (npm run combine; "partial" / "all"; needs approval). "trial" turns a plain script into a storyboard in a theme (npm run theme-test; create a project named "trial-<theme>" first, then run "voice", "stills" or "make" on it as usual). "example" fills a new, empty project with one of the two worked examples (a video from a script, or a talking-head edit) to open, change and make: where the open-source repo copies examples/<id> into projects/. "transcribe" writes word timings of an uploaded recording (needs "file"; read them in "log" or the output file). "qa" runs the quality check on its own and lists its findings in "log". "lean" makes a fast draft of a talking-head video at out/lean/cut.mp4 without touching the real one (no layouts, zooms, effects or shader transitions; no approval needed). "pace" measures a video\u2019s pacing in numbers, to compare a reference with a section of ours (needs "file"). "preview" makes one section as a short clip for a quick look (needs "section"; no approval needed). "frames" draws review stills of a talking-head video. "voice" narrates the script in the user\u2019s usual voice so the preview has sound, or with "recording" cuts their uploaded voiceover to the script. "template" builds the project from a template (needs "template" and "spec"). "clip" captures a public article or post as a source picture (needs "url"). "style" measures an uploaded reel\u2019s pace, grade and palette as the start of a style profile (needs "reel"); read its style.json and sheet, fill in fonts and captions, and save with the style endpoint only if the user wants it. One job per project at a time.',
  input: Type18.Object(
    {
      name: name2,
      kind: JobKind,
      raw: Type18.Optional(Type18.String({ description: 'For "cut": the uploaded take, for example "raw/take.mp4".' })),
      partial: Type18.Optional(Type18.Boolean({ description: 'For "combine": --partial, leave out shots with no usable piece yet.' })),
      all: Type18.Optional(Type18.Boolean({ description: 'For "combine": --all, include every shot.' })),
      theme: Type18.Optional(Type18.String({ description: 'For "trial": the built-in theme to try. The project must be named "trial-<theme>".' })),
      script: Type18.Optional(Type18.Array(Type18.String(), { description: 'For "trial": the script, one spoken line per shot.' })),
      listElevenLabs: Type18.Optional(Type18.Boolean({ description: 'For "voice": true only lists the voices of the user\u2019s ElevenLabs account, in "log" (npm run voice -- --list-elevenlabs).' })),
      styleName: Type18.Optional(Type18.String({ description: 'For "style": the name to keep the measured style under (npm run style -- from \u2026 --name <name>); default "measured".' })),
      example: Type18.Optional(Type18.Union([Type18.Literal("faceless-ai-voice"), Type18.Literal("talking-head")], { description: 'For "example": which worked example to copy into the (new, empty) project.' })),
      noCache: Type18.Optional(Type18.Boolean({ description: 'For "make", "combine" and "patch": true draws every frame again (--no-cache).' })),
      cols: Type18.Optional(Type18.Integer({ description: 'For "sketch": panels across the sheet (--cols).' })),
      density: Type18.Optional(Type18.Integer({ description: 'For "clip": device pixels per CSS pixel, 1 to 3 (clip --scale; default 2).' })),
      relevel: Type18.Optional(Type18.Boolean({ description: 'For "cut": true redoes only the sound of the existing cut (levelling, loudness; optional "lufs"), then run "footage" again.' })),
      gap: Type18.Optional(Type18.Number({ description: 'For "cut": --gap, the longest pause kept, in seconds (default 0.15).' })),
      padEnd: Type18.Optional(Type18.Number({ description: 'For "cut": --pad-end in seconds (default 0.22).' })),
      padIn: Type18.Optional(Type18.Number({ description: 'For "cut": --pad-in in seconds (default 0.07).' })),
      padOut: Type18.Optional(Type18.Number({ description: 'For "cut": --pad-out in seconds (default 0.1).' })),
      tight: Type18.Optional(Type18.Integer({ description: 'For "cut": --tight, 0 to 100.' })),
      lufs: Type18.Optional(Type18.Number({ description: 'For "cut": --lufs, the loudness to level to (default -14).' })),
      uncut: Type18.Optional(Type18.Boolean({ description: 'For "footage": true starts from a clip that is already edited or too short to cut (npm run footage -- --uncut); needs "video".' })),
      video: Type18.Optional(Type18.String({ description: 'For "footage" with "uncut": the uploaded clip, for example "raw/edited.mp4".' })),
      shots: Type18.Optional(Type18.Array(Type18.String(), { description: 'For "voice" with "recording": only these shot ids (--shot), for lines recorded again.' })),
      accept: Type18.Optional(Type18.Array(Type18.String(), { description: 'For "voice" with "recording": take these shot ids as heard (--accept).' })),
      from: Type18.Optional(Type18.Number({ description: 'For "frames" mode "run" and for "lean": where the stretch starts, in seconds.' })),
      to: Type18.Optional(Type18.Number({ description: 'For "frames" mode "run" and for "lean": where it ends, in seconds.' })),
      fps: Type18.Optional(Type18.Integer({ description: 'For "frames" mode "run": frames per second (default 6).' })),
      noCheck: Type18.Optional(Type18.Boolean({ description: 'For "frames": true skips the preview quality check afterwards.' })),
      noSound: Type18.Optional(Type18.Boolean({ description: 'For "lean": true leaves the sound out.' })),
      replaceWords: Type18.Optional(Type18.Boolean({ description: 'For "transcribe": true makes the transcript the project\u2019s word timings (re-transcribe after a cut).' })),
      preview: Type18.Optional(Type18.Boolean({ description: 'For "qa": true checks placement, captions and text before the video is made (npm run qa -- --preview).' })),
      qaWarn: Type18.Optional(Type18.Boolean({ description: 'For "make": true finishes successfully even when the quality check has findings (they are still reported in the log). Use only when the user accepts the findings.' })),
      scale: Type18.Optional(Type18.Union([Type18.Literal(0.5), Type18.Literal(1)], { description: 'For "make": 0.5 makes a half-size draft, quicker while iterating; make the final at full size.' })),
      file: Type18.Optional(Type18.String({ description: 'For "pace": the video in the project to measure, for example "out/cut.mp4" or an uploaded "assets/reference.mp4". Read the numbers in "log".' })),
      list: Type18.Optional(Type18.Boolean({ description: 'For "cut": true only prints the numbered transcript with what would be removed (read it in "log"), without cutting. Do this first, then cut with "drop" and "keep".' })),
      drop: Type18.Optional(Type18.String({ description: 'For "cut": word numbers from the listed transcript to remove as well, for example "12-15,40".' })),
      keep: Type18.Optional(Type18.String({ description: 'For "cut": word numbers to keep although they would be removed.' })),
      mode: Type18.Optional(Type18.Union([Type18.Literal("scenes"), Type18.Literal("strip"), Type18.Literal("moments"), Type18.Literal("run")], { description: 'For "frames": "run" draws a run of frames between "from" and "to"; "scenes" (one picture per section), "strip" (the whole video at a glance) or "moments" (with "seconds").' })),
      seconds: Type18.Optional(Type18.Array(Type18.Number(), { description: 'For "frames" with mode "moments": the times to look at.' })),
      section: Type18.Optional(Type18.String({ description: 'For "patch" and "preview": the section id, or a range in seconds such as "18.2-20.4".' })),
      label: Type18.Optional(Type18.String({ description: 'For "patch": what changed, in a few words.' })),
      marks: Type18.Optional(Type18.Array(Type18.String(), { description: 'For "patch": ids of the review notes this answers, for example ["m3"].' })),
      change: Type18.Optional(Type18.String({ description: 'For "undo": the id of the change to take back, or "last".' })),
      cuts: Type18.Optional(Type18.Array(Type18.Object({ start: Type18.Number(), end: Type18.Number() }), { description: 'For "trim": stretches to remove, in seconds on the current video.' })),
      recording: Type18.Optional(Type18.String({ description: 'For "voice": the uploaded voiceover, for example "voice/take.mp3".' })),
      template: Type18.Optional(Type18.String({ description: 'For "template": the template id from contentskills_list_templates.' })),
      spec: Type18.Optional(Type18.Record(Type18.String(), Type18.Unknown(), { description: 'For "template": its spec. File paths are relative to the project, for example "assets/01.jpg" (the examples show local paths; do not copy those).' })),
      url: Type18.Optional(Type18.String({ description: 'For "clip": the public web address of the article or post to capture.' })),
      source: Type18.Optional(Type18.String({ description: 'For "clip": a short name for the source, for example "nature"; it is saved as sources/<name>.png.' })),
      selector: Type18.Optional(Type18.String({ description: 'For "clip": CSS selector of the block to capture, if the job reports that it found no headline.' })),
      quotes: Type18.Optional(Type18.Array(Type18.String(), { description: 'For "clip": passages to locate in the page, to mark in the storyboard.' })),
      reel: Type18.Optional(Type18.String({ description: 'For "style": the uploaded reel to measure, for example "assets/reel.mp4".' }))
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ name: project, ...body }, context) => jobReport(unwrap(await context.api.jobs.start({ params: { name: project }, body })), context)
});
var getJob = defineTool({
  name: "contentskills_get_job",
  title: "Check a render job",
  description: "Returns how a job is going: its status, what it is doing now, and when it has finished, the files it made with links to view them, or why it failed.",
  input: Type18.Object({ jobId: Type18.String({ description: "The jobId from contentskills_start_job." }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, context) => jobReport(unwrap(await context.api.jobs.get({ params: { id: input.jobId } })), context)
});
var listTemplates = defineTool({
  name: "contentskills_list_templates",
  title: "List templates",
  description: 'Lists the templates: reusable video structures (a watchlist, a reaction and demo, a side-by-side comparison \u2026) that turn a short spec into a whole project. Each entry says what its spec takes and gives an example. Build one with contentskills_start_job, kind "template".',
  input: Type18.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.library.listTemplates()).templates.map(({ id, title, kind, summary, inputs, example }) => ({ id, title, kind, summary, inputs, example }))
});
var getHistory = defineTool({
  name: "contentskills_get_history",
  title: "List what can be undone",
  description: 'Lists the section changes made to a finished talking-head video, newest first (each can be taken back with contentskills_start_job, kind "undo", "change": its id or "last"), and the earlier whole videos kept beside the current one.',
  input: Type18.Object({ name: name2 }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.projects.history({ params: { name: input.name } }))
});
var getWords = defineTool({
  name: "contentskills_get_words",
  title: "Read the word timings",
  description: "The word timings of a talking-head video (the pipeline\u2019s words.json): every word as the captions will spell it, with its start and end in seconds.",
  input: Type18.Object({ name: name2 }, { additionalProperties: false }),
  readOnly: true,
  run: async ({ name: project }, { api }) => unwrap(await api.files.getWords({ params: { name: project } }))
});
var saveWords = defineTool({
  name: "contentskills_save_words",
  title: "Correct the word timings",
  description: 'Replaces the word timings of a talking-head video. Use it where the playbooks say to fix words.json: a misheard word (a name, a number) that the quality check reports as "captions-heard", or to supply a transcript of your own. Read them first with contentskills_get_words, change only what is wrong, and send the whole list back; then re-make the affected section.',
  input: Type18.Object({ name: name2, words: Type18.Array(Type18.Object({ text: Type18.String(), start: Type18.Number(), end: Type18.Number() }, { additionalProperties: true }), { description: "Every word, in order." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async ({ name: project, words }, { api }) => ({ ...unwrap(await api.files.saveWords({ params: { name: project }, body: { words } })), next: 'Re-make the section the words are in (contentskills_start_job kind "patch"), or the whole video.' })
});
var renderTools = [getWords, saveWords, getHistory, listTemplates, createUploadUrl, completeUpload2, listFiles2, startJob, getJob];

// src/tools/review.tools.ts
import { Type as Type19 } from "typebox";
var name3 = Type19.String({ description: "Project name." });
var listNotes = defineTool({
  name: "contentskills_list_notes",
  title: "List review notes",
  description: 'Lists what the user asked to change in a project: notes on single scenes of the storyboard (stage "storyboard") and on stretches of the finished video (stage "video", with start and end in seconds). Check this after the user has reviewed, and before every edit: open notes are the work to do.',
  input: Type19.Object({ name: name3, status: Type19.Optional({ ...MarkStatus, description: "Only notes with this status." }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => {
    const { marks: marks2 } = unwrap(await api.marks.list({ params: { name: input.name } }));
    return marks2.filter((mark) => !input.status || mark.status === input.status).map(({ id, stage, section, start, end, kind, status, note, reply, shots }) => ({
      id,
      stage,
      section,
      start,
      end,
      kind,
      status,
      note,
      reply,
      // Screenshots the user attached: open them through contentskills_list_files with prefix "review-shots/".
      ...shots.length ? { shots } : {}
    }));
  }
});
var updateNote = defineTool({
  name: "contentskills_update_note",
  title: "Answer or resolve a review note",
  description: 'Records what was done about a note. Set status "in-progress" when starting on it and "done" once the storyboard is changed, and say in "reply" what you changed, in one or two plain sentences the user will read. For a "question" note, answer in "reply" and leave the change to the user\u2019s next note.',
  input: Type19.Object(
    {
      name: name3,
      id: Type19.String({ description: 'The note\u2019s id, for example "m3".' }),
      status: Type19.Optional(MarkStatus),
      reply: Type19.Optional(Type19.String({ description: "What was changed, or the answer to a question." }))
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ name: project, id, ...body }, { api }) => unwrap(await api.marks.update({ params: { name: project, id }, body }))
});
var addNote = defineTool({
  name: "contentskills_add_note",
  title: "Add a review note",
  description: "Writes down a change the user asked for in chat, so it is tracked with the notes they left in the web app. Use the user\u2019s own words. Do not use this for your own ideas.",
  input: Type19.Object(
    {
      name: name3,
      note: Type19.String({ description: "What should happen, in the user\u2019s words." }),
      start: Type19.Number({ description: "Start of the stretch, in seconds into the video." }),
      end: Type19.Number({ description: "End of the stretch, in seconds." }),
      kind: Type19.Optional(MarkKind),
      section: Type19.Optional(Type19.String({ description: "The section or shot id it is about." }))
    },
    { additionalProperties: false }
  ),
  readOnly: false,
  run: async ({ name: project, ...body }, { api }) => unwrap(await api.marks.add({ params: { name: project }, body }))
});
var getSettings = defineTool({
  name: "contentskills_get_settings",
  title: "Get the user\u2019s settings and style",
  description: 'Returns the user\u2019s settings (their name, handle, role, brand and call-to-action keyword, which pieces show; loudness; caption position; voice) and their style profile (their own colours, fonts, caption look, pace and learnt preferences), if they have one. Read this before writing a storyboard, and follow the style\u2019s "prefs" and "notes".',
  input: Type19.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => {
    const settings2 = unwrap(await api.settings.get());
    const { style } = unwrap(await api.settings.getStyle());
    return { settings: settings2.merged, style };
  }
});
var updateSettings = defineTool({
  name: "contentskills_update_settings",
  title: "Update the user\u2019s settings",
  description: 'Replaces the user\u2019s own settings; anything left out falls back to the defaults, so send every value they should keep (read them first). Shape: {"me": {"name", "handle", "role", "brand", "keyword", "avatar"}, "audio": {"voiceLufs", "truePeak", "music": {"gain", "max", "duck"}, "effects": {"gain", "offset", "max", "duck"}}, "captions": {"bottom"}, "voice": {"provider": kokoro|elevenlabs|recorded}}. The style profile is not a setting: save it with contentskills_save_style. Change settings only when the user asks.',
  input: Type19.Object({ own: Type19.Record(Type19.String(), Type19.Unknown(), { description: "The user\u2019s own settings, whole." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.settings.update({ body: { own: input.own } })).merged
});
var saveStyle = defineTool({
  name: "contentskills_save_style",
  title: "Save the user\u2019s style profile",
  description: 'Saves the user\u2019s style profile: their look, laid over any theme. Shape: {"name", "theme" (the theme it was made for, required if it sets colours), "colors": {accent, accent2, accent3, ink, paper}, "fonts": {display, text}, "captions": {font, weight, size, case, color, highlight, background, words}, "grade": {\u2026}, "pace": {\u2026}, "notes": [..], "prefs": [{note, date, project}]}. It replaces the profile as a whole, so read it first with contentskills_get_settings and send everything it should keep. Use it to save a style measured from a reel (job kind "style"; fill in fonts and captions by looking at its sheet), or to remember a taste the user showed by adding to "prefs". A storyboard uses the profile with "style": "profile". Pass null to remove it.',
  input: Type19.Object({ style: Type19.Union([Type19.Record(Type19.String(), Type19.Unknown()), Type19.Null()], { description: "The whole style profile, or null." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.settings.updateStyle({ body: { style: input.style } }))
});
var styleName = Type19.String({ description: "The style\u2019s name: lowercase letters, digits and hyphens." });
var listStyles = defineTool({
  name: "contentskills_list_styles",
  title: "List the user\u2019s reference styles",
  description: 'The user\u2019s reference styles (the open-source style/references/<name>/): looks measured from reels they like, kept by name, each in full. A style job (kind "style", with "styleName") adds one. One with a "todo" still needs its fonts and captions filled in. npm run style -- show <name>.',
  input: Type19.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.settings.listStyles()).styles
});
var saveReferenceStyle = defineTool({
  name: "contentskills_save_reference_style",
  title: "Save a reference style",
  description: 'Saves a reference style under a name, whole: after a style job, look at its sheet (style-reference/sheet.jpg in the project), fill in "fonts" and "captions", delete "todo", and save it here. Same shape as the style profile. A storyboard can name it with "style": "<name>".',
  input: Type19.Object({ name: styleName, style: Type19.Record(Type19.String(), Type19.Unknown(), { description: "The whole style." }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => ({ ...unwrap(await api.settings.saveNamedStyle({ params: { name: input.name }, body: { style: input.style } })), next: "To make it the user\u2019s own look for every video: contentskills_use_style." })
});
var useStyle = defineTool({
  name: "contentskills_use_style",
  title: "Make a reference style the user\u2019s profile",
  description: 'npm run style -- use <name>: makes a reference style the user\u2019s style profile; what the profile has learnt ("prefs") is kept. A project wears the profile only when its storyboard says "style": "profile".',
  input: Type19.Object({ name: styleName }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.settings.useStyle({ params: { name: input.name } }))
});
var deleteStyle = defineTool({
  name: "contentskills_delete_style",
  title: "Delete a reference style",
  description: "Removes one of the user\u2019s reference styles. Only when the user asked.",
  input: Type19.Object({ name: styleName }, { additionalProperties: false }),
  readOnly: false,
  destructive: true,
  run: async (input, { api }) => unwrap(await api.settings.deleteNamedStyle({ params: { name: input.name } }))
});
var reviewTools = [listNotes, updateNote, addNote, getSettings, updateSettings, saveStyle, listStyles, saveReferenceStyle, useStyle, deleteStyle];

// src/tools/whoami.tool.ts
import { Type as Type20 } from "typebox";
var whoami = defineTool({
  name: "contentskills_whoami",
  title: "Who am I",
  description: "Returns the ContentSkills account this connection is signed in as. Use it to confirm the connection works.",
  input: Type20.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.me.get())
});

// src/tools/index.ts
var tools = [whoami, ...libraryTools, ...brandTools, ...projectTools, ...renderTools, ...reviewTools, ...skillTools];

// src/index.ts
var config = loadConfig();
var app = buildMcpHttpServer({
  verifier: createTokenVerifier({ authUrl: config.auth.url, jwtSecret: config.auth.jwtSecret }),
  tools,
  apiUrl: config.apiUrl,
  publicUrl: config.publicUrl,
  webUrl: config.webUrl,
  authorizationServer: `${config.auth.url.replace(/\/+$/, "")}/auth/v1`,
  logLevel: config.logLevel,
  isDev: config.isDev
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => void app.close().then(() => process.exit(0)));
}
await app.listen({ port: config.port, host: config.host });
//# sourceMappingURL=index.js.map