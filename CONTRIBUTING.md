# Contributing to ContentSkills

This page is for people changing the code. To just run it, see [README.md](README.md).
The rules the code follows are in [AGENTS.md](AGENTS.md); they apply to people as much as to agents.

## Packages

| Package | What it is |
|---|---|
| `packages/api-schema` | The API contract: every endpoint declared once in TypeBox, plus the typed client built from it. |
| `packages/api` | Fastify API. Auth, library, custom themes, projects, uploads, jobs. |
| `packages/mcp-server` | Stateless Streamable HTTP MCP server. Calls the API as the connected user. |
| `packages/web` | Next.js + Mantine web app, styled like the open-source dashboard. |
| `packages/worker-render` | BullMQ worker that runs the open-source pipeline on a project and stores what it makes. |
| `packages/preview` | The open-source rough-draft player, served on an origin of its own for the live preview. |
| `packages/library` | The built-in library as one generated catalog, and the rules for custom themes. |
| `packages/engine` | The storyboard timeline and checker: the open-source code vendored unchanged, plus its check rules ported to work in memory. |
| `packages/db` | Kysely schema and client; an in-process Postgres for tests. |
| `packages/storage` | Object storage port (Supabase Storage, and an in-memory one for tests). |
| `packages/queue` | BullMQ queue names and helpers. |
| `packages/shared` | Access-token verification, env reading. |
| `supabase/` | Local Supabase config and database migrations. |

## How the pieces fit

- **Auth and database are separate Supabase projects.** `SUPABASE_AUTH_*` says who the
  user is; `SUPABASE_DB_*` is where data and files live. Locally both point at one stack.
- **Three ways to prove who you are**, all sent as `Authorization: Bearer …`:
  a web session, an OAuth grant given to an MCP client (Supabase's OAuth 2.1 server,
  with the consent page at `/oauth/consent`), or an API key (`csk_…`, stored hashed).
- **Some things only the person can do**, signed in to the web app: approve a
  storyboard, and manage API keys. Routes declare this as `auth: 'session'`; an
  agent holding a key or an OAuth grant is refused.
- **Only the API and the workers touch the database**, through Kysely. Tables have
  row level security on with no policies.
- **Users** are copied into `public.users` by a trigger when auth and database are one
  project, and by the API on first sight of a token when they are not.
- **The built-in library ships with the code** as `packages/library/src/catalog.gen.json`.
  A user's own theme is a row that extends a built-in theme and stores only what it changes.
- **Object storage is a project's disk.** A job brings the project's files down into a
  scratch folder, runs the pipeline, and sends back what changed.
- **Every pipeline command is a job kind**: `stills`, `sketch`, `make`, `cut`, `footage`,
  `patch`, `undo`, `trim`, `voice`, `template`, `clip`, `style`. The worker runs the
  open-source script for each, unchanged.
- **Review notes** keep the open-source rules (ids `m1`, `m2`, … never reused). They are
  handed to the pipeline as its `review.json` and what a trim or patch did to them is
  carried back.
- **Settings and style** are per user: laid over the open-source defaults and given to
  the pipeline for that user's job only.
- **A custom theme** extends a built-in one and stores only what it changes, plus
  fonts, pieces and shader transitions of its own. Only some built-in themes read their
  palette from `theme.json` (the catalog marks them `recolorable`); on the others a
  custom theme changes shared pieces, fonts and the frame.
- **Agents write code for a theme**: a piece is a JavaScript module, a transition is a
  GLSL function. Both are stored as files of their own and run only by the render
  workers and the preview origin. `ALLOW_CUSTOM_CODE=false` turns this off.
- **The skills** are served as MCP prompts and tools: the video playbooks with a map from
  each local command to its hosted tool, the writing skills with the brand brief they
  share stored per user, and the two that run on the user's machine with their scripts.

## Run it locally

There are two ways to run it, and they run the same code.

**On one computer, for using it** (what the README describes): `npm run setup`, then `npm start`. One process
(`packages/local`) holds the API, the MCP server, the preview service and the render worker; the database is Postgres
inside that process (PGlite, kept in `.data/db`), file storage is a folder (`.data/storage`) behind signed links, the
queue is in memory, and there are no accounts: the web app is the user and an agent connects without a key. Needs
Node, FFmpeg and uv only.

**The hosted stack, for working on the service** (accounts, Supabase, Redis, a separate worker): `npm run setup --
--stack` once (needs Docker and the Supabase CLI as well), then:

```sh
npm run dev                 # Supabase and Redis if they are down, then API :4000, MCP :4100, preview :4200, web :3000, worker
```

What setup does, if you would rather do it by hand: `supabase start`; copy
`env.example` to `.env` and fill in the keys `supabase status` prints, plus a
`PREVIEW_SECRET` and a `SECRETS_KEY`; `npm run pipeline:sync`, then
`node pipeline/setup.mjs` inside `.pipeline/`; `npm run library:upload`.

```sh
npm run typecheck
npm test                    # runs the real migrations on an in-process Postgres; needs no services
npm run build
npm run smoke               # with `npm start` or `npm run dev` running: the whole product end to end (-- --stack to force the hosted way)
```

**Seeing where a job's time goes.** Start with `JOB_TIMINGS=true` (`JOB_TIMINGS=true npm start`, or in `.env` for the
worker) and each job's log ends with how long it waited in line and how long every step took. It is off by default.

## Deploying the render worker

Putting the whole service in production (Supabase, Redis, the four Node services, every setting) and shipping it under
your own name are in [docs/DEPLOYING.md](docs/DEPLOYING.md). This is the worker's part.

```sh
docker buildx build -f packages/worker-render/Dockerfile -t contentskills-worker-render .
```

Run one job per container and scale by adding containers. The image starts a
virtual display for the shader engine and runs the worker under it.

The workers run other people's code (pieces are JavaScript, transitions are GLSL)
and open web pages (`clip`). Three layers keep that contained:

- **Chrome's own sandbox**, kept on with the seccomp profile in
  `packages/worker-render/seccomp/chrome.json` (Docker's default plus the four
  system calls Chrome needs for its namespaces):
  `docker run --security-opt seccomp=packages/worker-render/seccomp/chrome.json -e CHROME_SANDBOX=1 …`
  Without both, the image falls back to running Chrome unsandboxed.
- **An egress proxy inside the worker**: the browser's traffic goes through it and
  reaches public addresses on ports 80 and 443 only.
- **Your network**: still give the workers no route to private ranges. The proxy
  covers the browser, not a process that has escaped it.

## After changing the library or the pipeline

`library/`, `pipeline/` and `templates/` are this repository's own folders. The worker and the previews run them from
a copy, `.pipeline/`, so that what a job writes while it runs (a user's private theme, their music) never lands in
the tracked files. `npm start` and `npm run dev` bring the copy up to date; by hand:

```sh
npm run pipeline:sync       # this repository → .pipeline/ (only changed files)
npm run library:build       # regenerate the catalog the app and the agents read, from library/
npm run engine:sync         # copy pipeline/timeline.js, sections.js and the examples into packages/engine
```

## Adding a base theme

A base theme is a folder, `library/themes/<name>/`, shipped to everyone. (A private theme is a user's own, kept in
their data and never in this repository; they make one in the app or through their agent.) The same goes for what a
theme holds: a piece, an effect, a transition or a caption style added to a folder here is for everyone.

```sh
npm run theme:new -- my-theme --from minimal    # a copy of an existing theme to start from, listed in index.json
npm run theme:export -- my-private-theme        # or: your own private theme from the app, as a base theme folder
```

Then make it its own. `docs/BUILDING-A-THEME.md` is the guide; the short version of what the folder holds:

| File | What it is |
|---|---|
| `theme.json` | Name, description, colours, fonts, frame. The only source of the palette |
| `kit.js` | The colours, type and drawing helpers its pieces import; reads `theme.json` |
| `RULES.md` | How to use the theme well: what an agent reads before writing a storyboard in it |
| `<category>/pieces/<id>.js` + `catalog.json` | Its pieces (`overlays`, `text`, `d3`, `three`, `scenes` …), each listed in its category's catalog |
| `captions/styles.js` | Its caption styles |
| `effects/theme_effects.py` + `catalog.json` | Effects only this theme has: `EFFECTS = {name: fn(img, progress, amount, frame, seed) -> img}` |
| `transitions/theme_transitions.py` + `catalog.json` | `PALETTE` for the shared transitions, and its own `PIXEL` (GLSL) and `VERTEX` (mesh) transitions |
| `fonts/`, `lottie/`, `art/` | Font files with their licences, animations, painted art |
| `*/clips/`, `make_previews.py` | The preview clips the Library page shows, and the script that draws them |

```sh
npm run theme:check -- my-theme                 # what a base theme must have (kit, rules, piece counts, previews)
npm run theme:test -- my-theme --stills         # a trial video from a five-line script: look at its frames
npm run library:build && npm test               # the catalog, and the fixture tests
npm start                                       # see it on the Library page and make a real video in it
```

Open a pull request with the folder. Videos and audio go through Git LFS (`.gitattributes`). Everything in a theme
must be original work or carry its licence beside the file (fonts: `<family>-LICENSE.txt`), and be listed in
`THIRD_PARTY_NOTICES.md` when it comes from another project.

## Adding an endpoint

1. Declare it in `packages/api-schema/src/modules/<module>.ts` with `defineRoute`.
2. Register it in `packages/api/src/routes/<module>.routes.ts` with `route(app, spec, handler)`.
   Handlers are thin: call a service, return the body, or throw a `ClientError`.
3. It is now typed in the web client (`api.<module>.<route>()`). To offer it to agents,
   add a tool in `packages/mcp-server/src/tools/`; the tool's input schema is TypeBox too.
