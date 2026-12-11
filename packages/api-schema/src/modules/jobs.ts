import { Type, type Static } from 'typebox';
import { Timestamp, Uuid } from '../common';
import { defineRoute } from '../route';
import { ProjectFile } from './files';
import { ProjectName } from './projects';

const Nullable = <T extends Parameters<typeof Type.Union>[0][number]>(schema: T) =>
  Type.Union([schema, Type.Null()]);

/**
 * `stills`: one picture per shot, to review the look. `sketch`: the whole storyboard on one sheet.
 * `make`: the video itself; needs the user's approval. `cut`: clean a raw take (silences, fillers).
 * `footage`: prepare a cut take for a talking-head storyboard.
 * `patch`: re-make one section of a finished talking-head video and splice it in. `undo`: take a patch back.
 * `trim`: take short stretches out of a finished talking-head video. `voice`: cut the user's recorded
 * voiceover to the script. `template`: build the project from a template and a spec.
 * `clip`: capture a public web page (an article headline, a post) as a source picture for a storyboard.
 * `style`: measure the look of an uploaded reel (pace, grade, palette) as the start of a style profile.
 * `preview`: make one section as a short clip for a quick look; needs no approval and leaves the video alone.
 * `lean`: a fast draft of a talking-head video (graphics over the footage in one pass, no quality check), written to
 * `out/lean/cut.mp4`; the real video is not touched. Layouts, zooms, effects and shader transitions are left out of it.
 * `carousel`: never started here: a carousel is rendered from the brand workspace (`POST /v1/brand/carousels`).
 * `transcribe`: word timings of an uploaded recording (needs `file`); with `replaceWords` they become the project's `words.json`.
 * `qa`: the quality check on its own: of the finished video, or with `preview` of placement, captions and text before making it.
 * `combine`: only the combining step of a make (no narration, no quality check), with `partial` or `all`; needs approval like `make`.
 * `trial`: the theme trial: turns `script` (one spoken line per shot) into a storyboard in `theme`. The project must be named `trial-<theme>`.
 * `example`: fills a new, empty project with one of the open-source repo's worked examples (`example`: its storyboard,
 * pictures, voice and footage), to open, change and make.
 * `pace`: measure a video's pacing in numbers (words per second, how often the picture changes).
 * `frames`: review stills of a talking-head project: one per section, a strip of the whole video, or chosen moments.
 */
export const JobKind = Type.Union([
  Type.Literal('stills'),
  Type.Literal('sketch'),
  Type.Literal('make'),
  Type.Literal('cut'),
  Type.Literal('footage'),
  Type.Literal('patch'),
  Type.Literal('undo'),
  Type.Literal('trim'),
  Type.Literal('voice'),
  Type.Literal('template'),
  Type.Literal('clip'),
  Type.Literal('style'),
  Type.Literal('preview'),
  Type.Literal('frames'),
  Type.Literal('pace'),
  Type.Literal('lean'),
  Type.Literal('carousel'),
  Type.Literal('transcribe'),
  Type.Literal('qa'),
  Type.Literal('combine'),
  Type.Literal('trial'),
  Type.Literal('example'),
]);
export type JobKind = Static<typeof JobKind>;

const WORDS = '^[0-9]{1,5}(-[0-9]{1,5})?(,[0-9]{1,5}(-[0-9]{1,5})?){0,199}$';

export const Job = Type.Object({
  id: Uuid,
  project: ProjectName,
  kind: JobKind,
  status: Type.Union([Type.Literal('queued'), Type.Literal('running'), Type.Literal('succeeded'), Type.Literal('failed')]),
  /** The storyboard revision the job runs on. */
  revision: Type.Integer(),
  /** The section a `patch` or `preview` job works on, when it names one. */
  section: Nullable(Type.String()),
  /** What it is doing now. */
  step: Nullable(Type.String()),
  /** The end of its output. */
  log: Nullable(Type.String()),
  error: Nullable(Type.String()),
  /** What it made, with links to read each file. Filled when it has succeeded. */
  outputs: Type.Array(ProjectFile),
  createdAt: Timestamp,
  startedAt: Nullable(Timestamp),
  finishedAt: Nullable(Timestamp),
});
export type Job = Static<typeof Job>;

export const jobs = {
  start: defineRoute({
    method: 'POST',
    path: '/v1/projects/:name/jobs',
    auth: 'user',
    summary: 'Start a render job on a project',
    tags: ['jobs'],
    params: Type.Object({ name: ProjectName }),
    body: Type.Object(
      {
        kind: JobKind,
        /** For `cut`: the uploaded raw take, for example `raw/take.mp4`. */
        raw: Type.Optional(Type.String({ pattern: '^raw/[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}$' })),
        /** For `make`: finish successfully when the quality check has findings; they are still reported. The video is kept either way. */
        qaWarn: Type.Optional(Type.Boolean()),
        /** For `make`: `0.5` makes a half-size draft, quicker to look at while iterating. Default: full size. For `preview`: `1` draws the section at full size (default: draft size). */
        scale: Type.Optional(Type.Union([Type.Literal(0.5), Type.Literal(1)])),
        /** For `clip`: page width in CSS pixels, seconds to let the page settle, and the tallest capture. */
        width: Type.Optional(Type.Integer({ minimum: 320, maximum: 1600 })),
        wait: Type.Optional(Type.Integer({ minimum: 0, maximum: 20 })),
        maxHeight: Type.Optional(Type.Integer({ minimum: 200, maximum: 4000 })),
        /** For `pace`: the video in the project to measure, for example `out/cut.mp4` or an uploaded `assets/reference.mp4`. */
        file: Type.Optional(Type.String({ pattern: '^(out/cut(-v[0-9]{1,3})?\\.mp4|out/sections/[a-z0-9-]{1,60}\\.mp4|edit/clean\\.mp4|footage\\.mp4|(assets|raw|voice)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,3}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(mp4|mov|m4v|webm|wav|mp3|m4a))$' })),
        /** For `cut`: only print the numbered transcript and what would be removed, without cutting. */
        list: Type.Optional(Type.Boolean()),
        /** For `cut`: the planner's dials, as the open-source command takes them (seconds, except `tight` in percent and `lufs`). */
        gap: Type.Optional(Type.Number({ minimum: 0, maximum: 3 })),
        padEnd: Type.Optional(Type.Number({ minimum: 0, maximum: 2 })),
        padIn: Type.Optional(Type.Number({ minimum: 0, maximum: 2 })),
        padOut: Type.Optional(Type.Number({ minimum: 0, maximum: 2 })),
        tight: Type.Optional(Type.Integer({ minimum: 0, maximum: 100 })),
        lufs: Type.Optional(Type.Number({ minimum: -30, maximum: -8 })),
        /** For `cut`: redo only the sound of the cut that exists (levelling and loudness); picture and timings stay. */
        relevel: Type.Optional(Type.Boolean()),
        /** For `footage`: start from a clip that is already edited or too short to cut, instead of a cut take. Needs `video`. */
        uncut: Type.Optional(Type.Boolean()),
        video: Type.Optional(Type.String({ pattern: '^(raw|assets|voice)(/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,3}/[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\\.(mp4|mov|m4v|webm|wav|mp3|m4a)$' })),
        /** For `voice` from a recording: only these shots, or take these shots as heard. With `list`, only print the plan. */
        shots: Type.Optional(Type.Array(Type.String({ pattern: '^[A-Za-z0-9][A-Za-z0-9_-]{0,60}$' }), { minItems: 1, maxItems: 60 })),
        accept: Type.Optional(Type.Array(Type.String({ pattern: '^[A-Za-z0-9][A-Za-z0-9_-]{0,60}$' }), { minItems: 1, maxItems: 60 })),
        /** For `make`: draw every frame again, whatever was kept from earlier makes. */
        noCache: Type.Optional(Type.Boolean()),
        /** For `frames` with mode "run" and for `lean`: the stretch to draw, in seconds. `fps` for a run of frames. */
        from: Type.Optional(Type.Number({ minimum: 0, maximum: 36000 })),
        to: Type.Optional(Type.Number({ minimum: 0, maximum: 36000 })),
        fps: Type.Optional(Type.Integer({ minimum: 1, maximum: 30 })),
        /** For `frames`: skip the preview quality check afterwards. For `lean`: no sound. */
        noCheck: Type.Optional(Type.Boolean()),
        noSound: Type.Optional(Type.Boolean()),
        /** For `lean`: how the captions are drawn. `browser` (default) draws them in the page; `ass` burns the storyboard's caption style in with ffmpeg from a subtitle file (same look, no motion); `off` renders with no captions. */
        captions: Type.Optional(Type.Union([Type.Literal('browser'), Type.Literal('ass'), Type.Literal('off')])),
        /** For `combine`: leave out shots with no usable piece (`partial`), or include every shot with its first candidate that is not rejected (`all`). */
        partial: Type.Optional(Type.Boolean()),
        all: Type.Optional(Type.Boolean()),
        /** For `trial`: the theme to try, and the script: one spoken line per shot (default: a five-line sample). */
        theme: Type.Optional(Type.String({ pattern: '^[a-z0-9][a-z0-9-]{0,39}$' })),
        script: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 400 }), { minItems: 1, maxItems: 40 })),
        /** For `voice`: only list the voices of the user's own ElevenLabs account (read them in the job's log). */
        listElevenLabs: Type.Optional(Type.Boolean()),
        /** For `style`: the name to keep the measured style under among the user's reference styles (default "measured"). With `url` instead of `reel`, the reel is downloaded from a public link. */
        styleName: Type.Optional(Type.String({ pattern: '^(?!profile$)[a-z0-9][a-z0-9-]{0,39}$' })),
        /** For `sketch`: how many panels across the sheet. For `clip`: device pixels per CSS pixel (default 2). */
        cols: Type.Optional(Type.Integer({ minimum: 1, maximum: 8 })),
        density: Type.Optional(Type.Integer({ minimum: 1, maximum: 3 })),
        /** For `example`: which worked example. */
        example: Type.Optional(Type.Union([Type.Literal('faceless-ai-voice'), Type.Literal('talking-head')])),
        /** For `transcribe`: make the transcript the project's own word timings (`words.json`). */
        replaceWords: Type.Optional(Type.Boolean()),
        /** For `qa`: check placement, captions and text before the video is made, instead of the finished video. */
        preview: Type.Optional(Type.Boolean()),
        /** For `cut`: word numbers from the listed transcript to remove, or to keep although they would be removed: `12-15,40`. */
        drop: Type.Optional(Type.String({ pattern: WORDS })),
        keep: Type.Optional(Type.String({ pattern: WORDS })),
        /** For `cut`: stretches of the recording with no word of their own to remove (a cough, a breath), in seconds: `12.3-12.9,40.1-40.6`. */
        sounds: Type.Optional(Type.String({ pattern: '^[0-9]{1,5}(\\.[0-9]{1,3})?-[0-9]{1,5}(\\.[0-9]{1,3})?(,[0-9]{1,5}(\\.[0-9]{1,3})?-[0-9]{1,5}(\\.[0-9]{1,3})?){0,99}$' })),
        /** For `frames`: `scenes` (one per section), `strip` (the whole video at a glance) or `moments` (with `seconds`). */
        mode: Type.Optional(Type.Union([Type.Literal('scenes'), Type.Literal('strip'), Type.Literal('moments'), Type.Literal('run')])),
        seconds: Type.Optional(Type.Array(Type.Number({ minimum: 0, maximum: 36000 }), { minItems: 1, maxItems: 12 })),
        /** For `patch` and `preview`: a section id, or a range in seconds such as `18.2-20.4`. */
        section: Type.Optional(Type.String({ pattern: '^([a-z0-9][a-z0-9-]{0,59}|[0-9]{1,5}(\\.[0-9]{1,3})?-[0-9]{1,5}(\\.[0-9]{1,3})?)$' })),
        /** For `patch`: what changed, in a few words, and the review notes it answers. */
        label: Type.Optional(Type.String({ maxLength: 120, pattern: '^[^-].*$' })),
        marks: Type.Optional(Type.Array(Type.String({ pattern: '^m[1-9][0-9]{0,8}$' }), { maxItems: 20 })),
        /** For `undo`: the id of the change to take back, or `last`. */
        change: Type.Optional(Type.String({ pattern: '^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$' })),
        /** For `trim`: the stretches to remove, in seconds on the current video. */
        cuts: Type.Optional(Type.Array(Type.Object({ start: Type.Number({ minimum: 0, maximum: 36000 }), end: Type.Number({ minimum: 0, maximum: 36000 }) }), { minItems: 1, maxItems: 20 })),
        /** For `voice`: the uploaded recording, for example `voice/take.mp3`. */
        recording: Type.Optional(Type.String({ pattern: '^voice(/[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}){1,3}$' })),
        /** For `template`: which template, and its spec. File paths in the spec are relative to the project. */
        template: Type.Optional(Type.String({ pattern: '^[a-z0-9][a-z0-9-]{0,59}$' })),
        spec: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
        /** For `clip`: the public page to capture, a name for the source, and passages to locate in it. */
        url: Type.Optional(Type.String({ maxLength: 2000, pattern: '^https?://' })),
        source: Type.Optional(Type.String({ pattern: '^[a-z0-9][a-z0-9-]{0,39}$' })),
        quotes: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 400, pattern: '^[^-]' }), { maxItems: 8 })),
        /** For `clip`: the CSS selector of the block to capture, when the page's headline is not found by itself. */
        selector: Type.Optional(Type.String({ minLength: 1, maxLength: 200, pattern: '^[^-]' })),
        /** For `style`: the uploaded reel, for example `assets/reel.mp4`. */
        reel: Type.Optional(Type.String({ pattern: '^assets(/[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}){1,3}$' })),
      },
      { additionalProperties: false },
    ),
    response: Job,
  }),
  list: defineRoute({
    method: 'GET',
    path: '/v1/projects/:name/jobs',
    auth: 'user',
    summary: 'The jobs of a project, newest first',
    tags: ['jobs'],
    params: Type.Object({ name: ProjectName }),
    response: Type.Object({ jobs: Type.Array(Job) }),
  }),
  get: defineRoute({
    method: 'GET',
    path: '/v1/jobs/:id',
    auth: 'user',
    summary: 'One job: its status, progress and what it made',
    tags: ['jobs'],
    params: Type.Object({ id: Uuid }),
    response: Job,
  }),
};
