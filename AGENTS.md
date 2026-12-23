# ContentSkills — instructions for coding agents

This file is for every coding agent. `CLAUDE.md` only imports it, so there is one source.

It has two parts, for two different jobs:

- **Part 1, "Set me up"**: the user cloned this repository and wants it running. They may be a beginner. Do it for them.
- **Part 2, "Contributing"**: you are changing this repository's code. The rules and a map of the code.

If the user says "set me up", "setup", "get this running" or "open my studio", you are in Part 1. Do not read Part 2 for that.

---

# Part 1: "Set me up" (the user wants to run it)

The user may not know what a terminal or npm is. Never ask them to type a command; run it for them and say in one plain
sentence what is happening. Never show them an error unread: say what it means and what you are doing about it.

It runs on their own computer, in one window: no Docker, no account, nothing to sign in to. It needs three tools and nothing else.

1. **Find the folder.** If the current folder is this repository (it has this file and `packages/local`), use it.
   Otherwise clone it where the user keeps their projects and work there.
2. **Check the three tools**: `node --version` (22 or newer), `ffmpeg -version`, `uv --version`. Install what is missing
   with the system's package manager, after asking: macOS `brew install node ffmpeg uv`; Windows
   `winget install OpenJS.NodeJS.LTS Gyan.FFmpeg astral-sh.uv`; Linux `apt install ffmpeg`, Node from nodejs.org,
   uv from `curl -LsSf https://astral.sh/uv/install.sh | sh`. `npm run setup` checks them again and prints the exact
   line for anything still missing.
   - On an Intel Mac (`uname -m` prints `x86_64`), do not install Homebrew: it no longer builds packages for Intel. Use
     Node's macOS installer (or its official tarball), uv from the same `curl` line as Linux, and the static Intel
     builds of `ffmpeg` and `ffprobe` from evermeet.cx (the macOS builds ffmpeg.org links to; they are two separate
     downloads, and the pipeline needs both) in a folder on PATH, such as `~/.local/bin`. Before using them, check each
     download against the `.sig` signature evermeet.cx publishes beside it: the signing key's fingerprint is
     `20F6 EA3E 0CFD 6B4C 5344 7A73 476C 4B61 1A66 0874`.
3. **Run `npm run setup`.** It is safe to run again and skips what is done. It takes about 3.4 GB of disk space (the
   voice, the transcriber and the browser the videos are drawn with) and takes a while: run it in the background, tell the user
   it will take a while, and that nothing is needed from them meanwhile. **Lite** (they say "lite", "small", or are short on disk space):
   `npm run setup -- --lite`, about 2.7 GB; it makes videos from a topic or script in the built-in voice and leaves out
   editing their own footage and narrating from their own recording (a plain `npm run setup` adds those later). Say that
   in one line.
4. **Check the skill is in the user's Claude Code**, so "edita este video" works from any folder: setup puts it in
   `~/.claude/skills/editar-video/`. If it is not there, or this folder was moved, run `npm run skill` here.
   **Then start it**: `node ~/.claude/skills/editar-video/studio.mjs open`. It starts the studio by itself, now and whenever it is off, and prints the address.
5. **You are already connected.** That same command runs every `contentskills_…` tool, in this very conversation: never
   ask the user to restart, open another session, add an MCP server or approve one. Read
   `.claude/skills/editar-video/SKILL.md` in this folder and follow it from here on. (An agent that prefers MCP finds the
   same tools at `http://localhost:4100/mcp`; Cursor, Gemini CLI, Codex and VS Code have it configured in this folder.)
6. Call `contentskills_get_settings`. If `settings.me.name` is empty or still "Your Name", or
   `settings.me.handle` is empty or still "yourhandle", ask what to save for each missing value. They can also give
   a role or skip this step. If they give values, change those fields in `settings.me`, then pass `me`, `audio`,
   `captions` and `voice` from `settings` as `own` to `contentskills_update_settings`, so their other preferences are
   kept. Leave `style` out: it is not a setting, and the save is refused with it.
7. **Tell the user**: "Listo. Abre http://localhost:3000 para ver tus videos. Cuando quieras uno, dime «edita este video» o
   «hazme un video sobre …», o escribe /editar-video."

**"Open my studio" / "open my dashboard"**: run `node ~/.claude/skills/editar-video/studio.mjs open`
and give them the address. Their videos, uploads and settings are kept in `.data/` between runs.

If setup stops, it says what is missing in plain words: fix that and run it again. If a port is taken, `npm start` says
which. Never delete `.data/` or `.pipeline/` to "start clean" without asking: the user's videos live in `.data/`.

**Once it runs, making videos is the studio command's job, not this file's.** Its tools carry their own instructions and the
playbooks (`contentskills_list_skills`): read `make-video` and `video-rules` there before the first video. The same
playbooks are in `skills/` in this folder, and the storyboard reference in `docs/REFERENCE.md`.

Running it as a hosted service for many people (accounts, Supabase, Redis, workers in containers) is Part 2,
`CONTRIBUTING.md` and `docs/DEPLOYING.md`: `npm run setup -- --stack`, then `npm run dev`.

---

# Part 2: Contributing (you are changing this repository)

`CONTRIBUTING.md` says how to run and test it. This part is the short list of rules plus a map of the code, so you do
not have to read the code base before starting.

**What this is.** ContentSkills, whole: the library (`library/`: themes, pieces, effects, transitions, sounds), the
pipeline that turns a storyboard into a video (`pipeline/`), the templates, examples and gallery, and the service
around them. An MCP client talks to a server, the user reviews and approves in a web app, and a worker renders. It
runs on one person's computer (`npm start`) or as a hosted service for many (`npm run dev`, containers). Nothing
depends on the user's filesystem; the only files that leave their machine are media they upload.

This repository succeeds the earlier `contentskills` repository, where an agent made a video by running the pipeline's
commands on the user's machine. Everything that could be done there must be possible here.

**The rule above all others: the library and the pipeline are the product; the service is how people reach them.**
Themes, pieces, effects, the storyboard format, the check rules, review notes, templates and skills have one home:
`library/`, `pipeline/`, `templates/`, `skills/`, `docs/`. The service runs them unchanged and never keeps a second
version of what they decide. A change to how a video looks or is checked is made there, and the service follows.

**Two kinds of theme, and the same for everything a theme holds** (pieces, effects, transitions, caption styles, kits):

- **Base themes** are folders in `library/themes/<name>/`, shipped to everyone. They are added and changed by pull
  request: `npm run theme:new`, `theme:check`, `theme:test` (see `CONTRIBUTING.md`, "Adding a base theme").
- **Private themes** belong to one user and never touch this repository: a row in `themes` (a base theme to start
  from, and their own colours, fonts and frame) plus their own files in `theme_files` and object storage (fonts,
  pieces, shaders, Lottie, art, a kit, caption styles, Python effects and transitions). The worker writes one out as
  a whole theme folder for the length of a job (`writeThemeFolder`). `npm run theme:export` turns one into a base
  theme folder, ready for a pull request.

## Three things never to do

1. **Never edit copied or generated files.** `packages/engine/vendor/*` is copied from `pipeline/` and `settings/` by
   `npm run engine:sync`; `packages/library/src/catalog.gen.json` is built from `library/` by `npm run library:build`;
   `.pipeline/` is the run folder, filled from this repository by `npm run pipeline:sync`. Change the source, then
   re-run the command.
2. **Never let anything but the user approve a storyboard.** Approval is the user's sign-off, given in the web app.
   Routes that need the person are declared `auth: 'session'`; an API key or an OAuth client is refused. Do not add
   an approve tool to the MCP server, and do not move a human-only route to `auth: 'user'`.
3. **Never put user-written text into code.** Storyboards, piece source, shaders, specs and notes are data. They are
   written to files of their own and read by fixed loaders. Arguments reach pipeline scripts through `spawn` with an
   argument list, never a shell string, and every one is validated by a schema pattern first.

## How a request flows

```
MCP client ──► mcp-server ──► api ──► Postgres (Kysely)         web ──► api
                                │ ──► Redis (BullMQ) ──► worker-render ──► pipeline/ (run from .pipeline/)
                                │ ──► object storage ◄──────────┘
web ──► preview (the pipeline's draft player, on its own origin)
```

- **`api-schema` is the contract.** Every endpoint is declared once there (TypeBox). The API registers it, the web
  app and the MCP server call it through the typed client, and the OpenAPI document is generated from it.
- **Only `api`, `worker-render` and `preview` touch the database**, through Kysely. Tables have row level security on
  with no policies. Every query is scoped to the owner by hand: a query without `owner_id` (or a join that implies
  it) is a bug.
- **Auth and database are separate Supabase projects** in configuration (`SUPABASE_AUTH_*`, `SUPABASE_DB_*`), even
  when both point at one stack. Never add a foreign key to `auth.users`; never read auth tables.
- **Object storage is a project's disk.** A job brings the project's files down into a scratch folder, runs the
  pipeline, and sends back what changed. Nothing durable lives on a worker.
- **The queue only carries a job id.** The `jobs` row is the record: status, step, log, error, result.

## Where things go

| You are adding | Put it in | Then |
|---|---|---|
| An endpoint | `api-schema/src/modules/<module>.ts` with `defineRoute` | register in `api/src/routes/<module>.routes.ts` with `route(app, spec, handler)` |
| Business logic | `api/src/services/<name>.service.ts` | wire it in `api/src/deps.ts` |
| A table or column | a new file in `supabase/migrations/` (never edit an applied one) | add it to `db/src/schema.ts` |
| An MCP tool | `mcp-server/src/tools/<area>.tools.ts` with `defineTool` | add it to that file's exported list |
| A job on the brand workspace (no video project) | as `carousel`: `brand.service.ts` starts it with `project_id` null, `worker-render/src/carousel.ts` runs the carousel script on files from storage | an MCP tool in `brand.tools.ts` |
| A pipeline command | a job kind: the `jobs_kind_check` migration, `JobKind` in `db` and `api-schema`, preconditions in `job.service.ts`, the command in `worker-render/src/commands.ts` | a label in `web/.../renders.tsx` |
| A check rule | port it into `engine/src/check.ts` from `pipeline/check.mjs`, keeping the wording | a fixture-based test |
| A page | `web/src/app/(app)/<route>/` | queries in `web/src/lib/queries/<domain>.ts` |
| Code used by two or more packages | `shared` (auth, env), `db`, `storage`, `queue`, `library` or `engine` | not before the second use |

## Rules for the code

**Routes are thin.** Validate (the spec does it), call a service, map its result to HTTP. No queries in a route.

**Services are makers that return a port.** `makeThingService(deps): ThingService`. The interface is the only public
surface; dependencies come in as arguments, so tests pass real ones built on test infrastructure. Do not hang
services on the Fastify instance.

**Services return result unions, routes branch on `t`.** `{ t: 'ok', … } | { t: 'not_found' } | { t: 'invalid',
message }`. A route's `switch` has no default, so a new case is a compile error until it is handled.

**Errors the caller sees are `ClientError`s** with a stable `code` and a message written for a person: what
happened and what to do. Anything else thrown becomes a generic 500 and is only logged. Never send a database or
pipeline error to a client unread.

**Messages are part of the product.** An agent acts on the text a tool returns. Say what is wrong, where, and the
fix, in the pipeline's own voice (`"scenes/x" does not exist in minimal`, not `validation failed`). Every tool
result that leaves the agent with a next step says it in `next`.

**Schemas.** TypeBox everywhere, including MCP tool inputs (TypeBox is JSON Schema, so nothing is declared twice).
Storyboards and plans are authored JSON: typed loosely in the contract and judged by the checker, not by the schema.
Every string that ends up as a path or a command argument has a `pattern`, and no pattern admits a leading `-`,
`..` or `/`.

**TypeScript.** Strict, `noUncheckedIndexedAccess`. `type` imports for types. `??` rather than `||` for defaults.
No `any` outside code that reads authored JSON, where it is marked. Files are `kebab-case`: `*.service.ts`,
`*.routes.ts`, `*.tools.ts`, `*.spec.ts`. Generated files end in `.gen.*`.

**Logging.** Pino, through `request.log` or the worker's logger; never `console.log`. Never log a token, a key or a
signed link.

**Limits.** Anything a user can create has a count limit and anything they can send has a size limit, each with a
message that says what the limit is.

## Rules for the worker

- **The pipeline is run, not reimplemented.** A job kind maps to the script for it in `pipeline/`
  (`worker-render/src/commands.ts`). If the pipeline's behaviour is wrong, fix it in `pipeline/`.
- **It runs from a copy, `.pipeline/`**, never from the tracked folders: a job writes a user's private theme, music
  and style into the pipeline's folders while it runs and the worker sweeps them out again. `npm start` and
  `npm run dev` bring the copy up to date (`scripts/pipeline-sync.mjs`); the worker image is built from the same folders.
- **One job per worker at a time.** The pipeline keeps one folder per project name and uses every core.
  On one computer (`npm start`) there are two such workers in the one process: a line for long jobs (a make, a cut) in
  `.pipeline/` and a line for short ones (`isQuickKind` in `commands.ts`: the storyboard's pictures, a trim) in
  `.pipeline-quick/`, a second copy with the installed tools linked. Two jobs never share a run folder, and a project
  still has one job at a time, whichever line it is in (`handOff` sends its next job to the line it belongs to).
- **The pipeline process gets a scrubbed environment** (`pipelineEnv`): never the database URL, the storage key or
  Redis. A key it needs (ElevenLabs) is added for the one job that uses it.
- **What a job leaves behind is removed**: the project folder, a custom theme's folder, the settings and style
  files. Only the frame cache is kept, per project.
- **A job runs the storyboard it was started on** (`jobs.revision`, read from `project_revisions`), never the current
  one: what runs is what the API checked. Theme names are checked again in the worker, because they become folder names.
- **A job says it is alive** (`heartbeat_at`); the API fails one that has gone quiet, so a dead worker cannot block a project.
- **Before each job the worker sweeps** the pipeline folder of anything that is not the pipeline's own.
- **A job always ends.** It is claimed once, has a time limit, and is marked `failed` with a readable reason if
  anything throws. Whatever it made before failing is still stored.
- **The workers run other people's code** (pieces are JavaScript, transitions are GLSL, `clip` opens web pages).
  Treat the worker as hostile territory: no route to private networks, nothing secret on its disk.
- **A private theme's Python and caption styles are different in kind.** Pieces run in Chrome's sandbox and shaders
  on the GPU; a theme's `theme_effects.py` and `theme_transitions.py` run inside the pipeline's own process, and so
  does its `captions/styles.js`, which the pipeline imports itself (`pipeline/cache.mjs`). They are accepted and
  written out only with `ALLOW_THEME_PYTHON=true` (API and worker): always on a person's own computer (`npm start`),
  and on a hosted service only once every job runs in a container of its own. A new kind of theme file that Node or
  Python reads goes in `IN_PROCESS_THEME_KINDS` (`shared/src/theme-files.ts`).

## Rules for tests

- **A test must be able to fail for a real defect.** No test of a mock, no test that restates the code.
- **Use the real thing one layer down.** API tests run the real migrations on an in-process Postgres
  (`@contentskills/db/testing`) and call the server over HTTP with the real typed client. MCP tests drive a real
  MCP client through the real API. Only the edges are stood in for: object storage, the queue, the pipeline process.
- **Use the examples as fixtures** (`engine/test/fixtures`, copied from `examples/` by `npm run engine:sync`, not by hand).
- **Every route that takes an owner has a test that a second user gets 404**, and every human-only route a test
  that an API key and an OAuth client get 403.
- `npm test` needs no services. Run it, `npm run typecheck` and `npm run build` before calling work done.
- **`npm run smoke`** drives the whole product against the running local stack as a new user (sign-up, API key, MCP tools,
  upload, stills, approval, a real video, a note, finish). Run it after any change to jobs, auth, the worker or the MCP tools.
- **Verify the real path too.** Tests stand in for the pipeline; a change to jobs, themes or the worker is not done
  until a real job has run through the local stack and you have looked at what it made.

## Rules for the web app

- **It has one look**, the brand of the course "Edición con IA desde cero": ink sidebar, cream workspace, Archivo, and
  amber (always with ink text on it) for the one main action and what is chosen. A page's title is wide and uppercase,
  with at most one word in `cs-hl`. Tokens and the rules Mantine's theme cannot express are in `web/src/app/globals.css`; the Mantine theme is in
  `web/src/app/theme.ts`. Use the tokens (`var(--cs-…)`) and the classes there (`cs-pill`, `cs-count`), never a
  literal colour in a component. There are no gradients. In CSS write `font-stretch: expanded`, not `125%`: the build
  folds it into the `font` shorthand, where a percentage is invalid and the whole rule is dropped.
- **The web app holds no data logic.** It signs in with Supabase and calls the API through the typed client. No
  server actions that reach a database.
- **Server state lives in TanStack Query**, one `queryOptions` factory per resource in `lib/queries/`. Every query
  has a loading state, an error state with a retry, and an empty state that says what to do next.
- **It stays small on purpose.** There is no settings page and no brand page: the agent saves the user's name, handle
  and preferences. Claude Code finds one skill in this folder, `editar-video`, the only one a student sees; the playbooks
  in `skills/` are read through the studio command.
- **The user is not a developer.** Labels say what a thing does for them ("Make the video"), not what it is called
  in the code ("Start make job").
- Keep a component beside the route that uses it; move it to `components/` when a second route needs it.

## After changing the library or the pipeline

```sh
npm run pipeline:sync     # library/, pipeline/, templates/ … → .pipeline/ (npm start and npm run dev do this themselves)
npm run library:build     # themes, pieces, effects, templates and skills → catalog.gen.json
npm run engine:sync       # pipeline/timeline.js, sections.js, settings defaults, example storyboards → vendor/
npm run library:upload    # preview clips and sounds → the public library bucket (the hosted service only)
```

Then `npm test`: the fixture tests say what moved. A new pipeline command is a new job kind; a new check rule in
`pipeline/check.mjs` is ported into `engine/src/check.ts`, so the API answers as the pipeline will.

## Map for agents (read this instead of the code)

| Path | What is in it |
|---|---|
| `packages/api-schema/src/modules/` | One file per area: `projects`, `jobs`, `files`, `marks`, `library`, `music`, `brand`, `settings`, `secrets`, `api-keys`, `me`, `system`. `route.ts` is `defineRoute`; `client.ts` the typed client |
| `packages/api/src/server.ts`, `deps.ts` | The Fastify app (error shape, auth plugin, routes) and the one place services are built |
| `packages/api/src/plugins/auth.ts` | Session, OAuth client or API key → `request.user` with `via` |
| `packages/api/src/services/` | `project` (check, approval, revisions), `job` (preconditions per kind), `file` (uploads), `mark` (review notes), `library` + `theme-store` + `theme-file` (themes, fonts, pieces, shaders), `settings`, `secret`, `music` (the user's own music beds), `brand` (the Personal Brand OS workspace: weeks, posts, slides, styles), `api-key`, `user` |
| `packages/api/src/lib/` | `route.ts` (registers a spec), `errors.ts`, `public-url.ts` (what a worker may open) |
| `packages/mcp-server/src/` | `server.ts` (HTTP, OAuth metadata), `mcp.ts` (tools, prompts, the instructions every client gets), `tools/` |
| `packages/worker-render/src/` | `run-job.ts` (a job's life), `workspace.ts` (storage ↔ scratch folder, custom themes), `commands.ts` (kind → pipeline script), `run-command.ts` (the child process), `carousel.ts` (a carousel's slides, from the brand workspace) |
| `packages/preview/src/server.ts`, `static/` | The draft player on its own origin: public static files, per-project cookie; `static/caption.html` draws one caption style live for the library's cards; `static/storyboard-player.html` is the storyboard page's live picture with the full sound mix, driven by the web app with messages |
| `library/` | The library everyone gets: `themes/<name>/` (base themes: `theme.json`, `kit.js`, `RULES.md`, pieces by category, effects, transitions, fonts, captions), `ui/` (kits), `_shared/` (pieces, effects, sounds, engines every theme uses), `models/` |
| `pipeline/` | The scripts that make a video (`make.mjs`, `check.mjs`, `stills.mjs`, `patch.mjs`, `check-theme.mjs`, `theme-test.mjs` …) and its draft player (`draft/`). `dashboard/` is the small local server those scripts start to draw pages; it is not a screen of this product |
| `templates/`, `examples/`, `gallery/`, `settings/`, `style/` | Video templates; the two worked examples; the showcase the Gallery page shows; the settings defaults; an example style profile |
| `packages/engine/` | `vendor/` (the pipeline's timeline and sections code, copied), `src/check.ts` (the ported checker), `src/settings.ts` |
| `packages/library/` | `scripts/build-catalog.mjs`, `src/custom-theme.ts` (validate and resolve a user's theme) |
| `packages/db/` | `schema.ts` (Kysely types), `client.ts`, `testing.ts` (in-process Postgres with the migrations) |
| `packages/worker-render/seccomp/`, `chrome-wrapper.sh`, `src/egress-proxy.ts` | The worker's hardening: the seccomp profile that lets Chrome keep its sandbox, and the proxy that keeps pages off private networks |
| `packages/local/` | `npm start`: the whole service in one process on the user's own computer. The same API, MCP server, preview and worker, with the database (PGlite in `.data/`), file storage (a folder) and queue (in memory) swapped in, and no accounts |
| `scripts/` | `setup.mjs` (one-time setup; `--stack` for the hosted stack), `dev.mjs` (start everything against Supabase and Redis), `smoke.mjs` (end-to-end check, of whichever is running), `pipeline-sync.mjs` (this repository → `.pipeline/`), `studio.mjs` (every MCP tool as one command, what the student's agent uses; `listen` brings the notes the person sends into its chat), `install-skill.mjs` (puts the skill in the user's Claude Code), `theme.mjs` (`theme:new`, `theme:export`, `theme:check`, `theme:test`) |
| `packages/storage/`, `queue/`, `shared/` | The object-storage port, BullMQ helpers, token verification and env reading |
| `packages/web/src/app/` | `(app)/` signed-in pages (`projects`, `library`, `gallery`), `login`, `oauth/consent`, `theme.ts`, `globals.css` |
| `supabase/migrations/` | The schema, in order. One change per file, with a comment saying why |

## Commits to this repository

Commit only when the user asks. One change per commit, in the present tense, saying what the change does for the
product. Never commit `.env`, `.pipeline/` or anything under a `dist/` or `.next/`.
