import type { Job } from '@contentskills/api-schema';
import { JobKind } from '@contentskills/api-schema';
import { Type } from 'typebox';
import { defineTool, unwrap, type ToolContext } from './tool';

const name = Type.String({ description: 'Project name.' });

function jobReport(job: Job, context: ToolContext) {
  const running = job.status === 'queued' || job.status === 'running';
  let next: string;
  if (running) next = 'Still working. Call contentskills_get_job again in about 20 seconds.';
  else if (job.status === 'failed') next = 'It failed. Read "error", fix the storyboard, save it and start the job again.';
  else if (job.kind === 'make') next = `The video is made. Send the user to ${context.webUrl}/projects/${job.project} to watch it.`;
  else next = 'Done. Look at the outputs before going on.';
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
    ...(job.status === 'failed' || job.kind === 'cut' || job.kind === 'pace' || job.kind === 'qa' || job.kind === 'transcribe' || job.kind === 'voice' ? { log: job.log?.slice(-6000) ?? null } : {}),
    next,
  };
}

const createUploadUrl = defineTool({
  name: 'contentskills_create_upload_url',
  title: 'Get a link to upload a file',
  description:
    'Returns a link for sending one media file from this computer into a project. Send the file’s bytes with an HTTP PUT to "url" with the given "headers" ' +
    '(for example: curl -X PUT -H "content-type: image/jpeg" --data-binary @photo.jpg "<url>"), then call contentskills_complete_upload. ' +
    'A storyboard refers to the uploaded file as "projects/<project>/<path>".',
  input: Type.Object(
    {
      name,
      path: Type.String({ description: 'Where it goes in the project: "assets/<file>" for pictures and clips, "raw/<file>" for a raw take to cut, "voice/<file>" for a recorded voiceover.' }),
      contentType: Type.String({ description: 'The file’s media type, for example "image/jpeg" or "video/mp4".' }),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async ({ name: project, ...body }, { api }) => {
    const { file, upload } = unwrap(await api.files.createUpload({ params: { name: project }, body }));
    return { fileId: file.id, path: file.path, upload, next: 'PUT the file to upload.url with upload.headers, then call contentskills_complete_upload with this fileId.' };
  },
});

const completeUpload = defineTool({
  name: 'contentskills_complete_upload',
  title: 'Confirm an upload',
  description: 'Confirms that a file sent to an upload link has arrived, making it usable in storyboards and jobs.',
  input: Type.Object({ name, fileId: Type.String({ description: 'The fileId from contentskills_create_upload_url.' }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const file = unwrap(await api.files.completeUpload({ params: { name: input.name, id: input.fileId } }));
    return { path: file.path, bytes: file.bytes, status: file.status, use: `projects/${input.name}/${file.path}` };
  },
});

const listFiles = defineTool({
  name: 'contentskills_list_files',
  title: 'List a project’s files',
  description: 'Lists the files in a project: what was uploaded and what jobs have made (stills in out/review/, the video at out/cut.mp4, the quality sheet at out/qa.png), each with a link to read it.',
  input: Type.Object({ name, prefix: Type.Optional(Type.String({ description: 'Only paths starting with this, for example "out/review/".' })) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) =>
    unwrap(await api.files.list({ params: { name: input.name }, query: input.prefix ? { prefix: input.prefix } : {} })).files.map((file) => ({
      path: file.path,
      role: file.role,
      status: file.status,
      bytes: file.bytes,
      url: file.url,
    })),
});

const startJob = defineTool({
  name: 'contentskills_start_job',
  title: 'Start a render job',
  description:
    'Starts work on a project and returns at once with a jobId; follow it with contentskills_get_job. Kinds: ' +
    '"stills" draws one picture per shot, to check the look (no approval needed). "sketch" draws the whole storyboard on one sheet (no approval needed). ' +
    '"make" renders the video; it is refused until the user has approved the storyboard in the web app. ' +
    '"cut" cleans an uploaded raw take (needs "raw"). "footage" prepares a cut take for a talking-head storyboard and writes a starter storyboard. ' +
    'On a finished talking-head video: "patch" re-makes one section after you changed only that section’s storyboard entries (needs "section"), "undo" takes a patch back, "trim" removes stretches (needs "cuts"). ' +
    '"combine" is only the combining step of a make (npm run combine; "partial" / "all"; needs approval). "trial" turns a plain script into a storyboard in a theme (npm run theme-test; create a project named "trial-<theme>" first, then run "voice", "stills" or "make" on it as usual). ' +
    '"example" fills a new, empty project with one of the two worked examples (a video from a script, or a talking-head edit) to open, change and make: where the open-source repo copies examples/<id> into projects/. ' +
    '"transcribe" writes word timings of an uploaded recording (needs "file"; read them in "log" or the output file). "qa" runs the quality check on its own and lists its findings in "log". ' +
    '"lean" makes a fast draft of a talking-head video at out/lean/cut.mp4 without touching the real one (no layouts, zooms, effects or shader transitions; no approval needed). "pace" measures a video’s pacing in numbers, to compare a reference with a section of ours (needs "file"). "preview" makes one section as a short clip for a quick look (needs "section"; no approval needed). "frames" draws review stills of a talking-head video. ' +
    '"voice" narrates the script in the user’s usual voice so the preview has sound, or with "recording" cuts their uploaded voiceover to the script. "template" builds the project from a template (needs "template" and "spec"). ' +
    '"clip" captures a public article or post as a source picture (needs "url"). "style" measures an uploaded reel’s pace, grade and palette as the start of a style profile (needs "reel"); read its style.json and sheet, fill in fonts and captions, and save with the style endpoint only if the user wants it. One job per project at a time.',
  input: Type.Object(
    {
      name,
      kind: JobKind,
      raw: Type.Optional(Type.String({ description: 'For "cut": the uploaded take, for example "raw/take.mp4".' })),
      partial: Type.Optional(Type.Boolean({ description: 'For "combine": --partial, leave out shots with no usable piece yet.' })),
      all: Type.Optional(Type.Boolean({ description: 'For "combine": --all, include every shot.' })),
      theme: Type.Optional(Type.String({ description: 'For "trial": the built-in theme to try. The project must be named "trial-<theme>".' })),
      script: Type.Optional(Type.Array(Type.String(), { description: 'For "trial": the script, one spoken line per shot.' })),
      listElevenLabs: Type.Optional(Type.Boolean({ description: 'For "voice": true only lists the voices of the user’s ElevenLabs account, in "log" (npm run voice -- --list-elevenlabs).' })),
      styleName: Type.Optional(Type.String({ description: 'For "style": the name to keep the measured style under (npm run style -- from … --name <name>); default "measured".' })),
      example: Type.Optional(Type.Union([Type.Literal('faceless-ai-voice'), Type.Literal('talking-head')], { description: 'For "example": which worked example to copy into the (new, empty) project.' })),
      noCache: Type.Optional(Type.Boolean({ description: 'For "make", "combine" and "patch": true draws every frame again (--no-cache).' })),
      cols: Type.Optional(Type.Integer({ description: 'For "sketch": panels across the sheet (--cols).' })),
      density: Type.Optional(Type.Integer({ description: 'For "clip": device pixels per CSS pixel, 1 to 3 (clip --scale; default 2).' })),
      relevel: Type.Optional(Type.Boolean({ description: 'For "cut": true redoes only the sound of the existing cut (levelling, loudness; optional "lufs"), then run "footage" again.' })),
      gap: Type.Optional(Type.Number({ description: 'For "cut": --gap, the longest pause kept, in seconds (default 0.15).' })),
      padEnd: Type.Optional(Type.Number({ description: 'For "cut": --pad-end in seconds (default 0.22).' })),
      padIn: Type.Optional(Type.Number({ description: 'For "cut": --pad-in in seconds (default 0.07).' })),
      padOut: Type.Optional(Type.Number({ description: 'For "cut": --pad-out in seconds (default 0.1).' })),
      tight: Type.Optional(Type.Integer({ description: 'For "cut": --tight, 0 to 100.' })),
      lufs: Type.Optional(Type.Number({ description: 'For "cut": --lufs, the loudness to level to (default -14).' })),
      uncut: Type.Optional(Type.Boolean({ description: 'For "footage": true starts from a clip that is already edited or too short to cut (npm run footage -- --uncut); needs "video".' })),
      video: Type.Optional(Type.String({ description: 'For "footage" with "uncut": the uploaded clip, for example "raw/edited.mp4".' })),
      shots: Type.Optional(Type.Array(Type.String(), { description: 'For "voice" with "recording": only these shot ids (--shot), for lines recorded again.' })),
      accept: Type.Optional(Type.Array(Type.String(), { description: 'For "voice" with "recording": take these shot ids as heard (--accept).' })),
      from: Type.Optional(Type.Number({ description: 'For "frames" mode "run" and for "lean": where the stretch starts, in seconds.' })),
      to: Type.Optional(Type.Number({ description: 'For "frames" mode "run" and for "lean": where it ends, in seconds.' })),
      fps: Type.Optional(Type.Integer({ description: 'For "frames" mode "run": frames per second (default 6).' })),
      noCheck: Type.Optional(Type.Boolean({ description: 'For "frames": true skips the preview quality check afterwards.' })),
      noSound: Type.Optional(Type.Boolean({ description: 'For "lean": true leaves the sound out.' })),
      captions: Type.Optional(Type.Union([Type.Literal('browser'), Type.Literal('ass'), Type.Literal('off')], { description: 'For "lean": how the captions are drawn. "browser" (default) draws them in the page; "ass" burns the storyboard’s caption style in with ffmpeg (quicker; the same font and colours, no motion, and a style built by a helper falls back to plain captions); "off" renders with no captions.' })),
      replaceWords: Type.Optional(Type.Boolean({ description: 'For "transcribe": true makes the transcript the project’s word timings (re-transcribe after a cut).' })),
      preview: Type.Optional(Type.Boolean({ description: 'For "qa": true checks placement, captions and text before the video is made (npm run qa -- --preview).' })),
      qaWarn: Type.Optional(Type.Boolean({ description: 'For "make": true finishes successfully even when the quality check has findings (they are still reported in the log). Use only when the user accepts the findings.' })),
      scale: Type.Optional(Type.Union([Type.Literal(0.5), Type.Literal(1)], { description: 'For "make": 0.5 makes a half-size draft, quicker while iterating; make the final at full size.' })),
      file: Type.Optional(Type.String({ description: 'For "pace": the video in the project to measure, for example "out/cut.mp4" or an uploaded "assets/reference.mp4". Read the numbers in "log".' })),
      list: Type.Optional(Type.Boolean({ description: 'For "cut": true only prints the numbered transcript with what would be removed, then the sounds no word accounts for and words said twice (read it in "log"), without cutting. Do this first, then cut with "drop", "keep" and "sounds".' })),
      sounds: Type.Optional(Type.String({ description: 'For "cut": stretches of the recording with no word of their own to remove (a cough, a breath, a click), in seconds as the log prints them, for example "12.3-12.9,40.1-40.6".' })),
      drop: Type.Optional(Type.String({ description: 'For "cut": word numbers from the listed transcript to remove as well, for example "12-15,40".' })),
      keep: Type.Optional(Type.String({ description: 'For "cut": word numbers to keep although they would be removed.' })),
      mode: Type.Optional(Type.Union([Type.Literal('scenes'), Type.Literal('strip'), Type.Literal('moments'), Type.Literal('run')], { description: 'For "frames": "run" draws a run of frames between "from" and "to"; "scenes" (the storyboard’s frames: one picture per section with its graphics, quick, no quality check; the project page shows them as a grid), "strip" (the whole video at a glance) or "moments" (with "seconds").' })),
      seconds: Type.Optional(Type.Array(Type.Number(), { description: 'For "frames" with mode "moments": the times to look at.' })),
      section: Type.Optional(Type.String({ description: 'For "patch" and "preview": the section id, or a range in seconds such as "18.2-20.4".' })),
      label: Type.Optional(Type.String({ description: 'For "patch": what changed, in a few words.' })),
      marks: Type.Optional(Type.Array(Type.String(), { description: 'For "patch": ids of the review notes this answers, for example ["m3"].' })),
      change: Type.Optional(Type.String({ description: 'For "undo": the id of the change to take back, or "last".' })),
      cuts: Type.Optional(Type.Array(Type.Object({ start: Type.Number(), end: Type.Number() }), { description: 'For "trim": stretches to remove, in seconds on the current video.' })),
      recording: Type.Optional(Type.String({ description: 'For "voice": the uploaded voiceover, for example "voice/take.mp3".' })),
      template: Type.Optional(Type.String({ description: 'For "template": the template id from contentskills_list_templates.' })),
      spec: Type.Optional(Type.Record(Type.String(), Type.Unknown(), { description: 'For "template": its spec. File paths are relative to the project, for example "assets/01.jpg" (the examples show local paths; do not copy those).' })),
      url: Type.Optional(Type.String({ description: 'For "clip": the public web address of the article or post to capture.' })),
      source: Type.Optional(Type.String({ description: 'For "clip": a short name for the source, for example "nature"; it is saved as sources/<name>.png.' })),
      selector: Type.Optional(Type.String({ description: 'For "clip": CSS selector of the block to capture, if the job reports that it found no headline.' })),
      quotes: Type.Optional(Type.Array(Type.String(), { description: 'For "clip": passages to locate in the page, to mark in the storyboard.' })),
      reel: Type.Optional(Type.String({ description: 'For "style": the uploaded reel to measure, for example "assets/reel.mp4".' })),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async ({ name: project, ...body }, context) => jobReport(unwrap(await context.api.jobs.start({ params: { name: project }, body })), context),
});

const getJob = defineTool({
  name: 'contentskills_get_job',
  title: 'Check a render job',
  description: 'Returns how a job is going: its status, what it is doing now, and when it has finished, the files it made with links to view them, or why it failed.',
  input: Type.Object({ jobId: Type.String({ description: 'The jobId from contentskills_start_job.' }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, context) => jobReport(unwrap(await context.api.jobs.get({ params: { id: input.jobId } })), context),
});

const listTemplates = defineTool({
  name: 'contentskills_list_templates',
  title: 'List templates',
  description:
    'Lists the templates: reusable video structures (a watchlist, a reaction and demo, a side-by-side comparison …) that turn a short spec into a whole project. ' +
    'Each entry says what its spec takes and gives an example. Build one with contentskills_start_job, kind "template".',
  input: Type.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) =>
    unwrap(await api.library.listTemplates()).templates.map(({ id, title, kind, summary, inputs, example }) => ({ id, title, kind, summary, inputs, example })),
});

const getHistory = defineTool({
  name: 'contentskills_get_history',
  title: 'List what can be undone',
  description:
    'Lists the section changes made to a finished talking-head video, newest first (each can be taken back with contentskills_start_job, kind "undo", "change": its id or "last"), and the earlier whole videos kept beside the current one.',
  input: Type.Object({ name }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.projects.history({ params: { name: input.name } })),
});

const getWords = defineTool({
  name: 'contentskills_get_words',
  title: 'Read the word timings',
  description: 'The word timings of a talking-head video (the pipeline’s words.json): every word as the captions will spell it, with its start and end in seconds.',
  input: Type.Object({ name }, { additionalProperties: false }),
  readOnly: true,
  run: async ({ name: project }, { api }) => unwrap(await api.files.getWords({ params: { name: project } })),
});

const saveWords = defineTool({
  name: 'contentskills_save_words',
  title: 'Correct the word timings',
  description:
    'Replaces the word timings of a talking-head video. Use it where the playbooks say to fix words.json: a misheard word (a name, a number) that the quality check reports as "captions-heard", or to supply a transcript of your own. Read them first with contentskills_get_words, change only what is wrong, and send the whole list back; then re-make the affected section.',
  input: Type.Object({ name, words: Type.Array(Type.Object({ text: Type.String(), start: Type.Number(), end: Type.Number() }, { additionalProperties: true }), { description: 'Every word, in order.' }) }, { additionalProperties: false }),
  readOnly: false,
  run: async ({ name: project, words }, { api }) => ({ ...unwrap(await api.files.saveWords({ params: { name: project }, body: { words } })), next: 'Re-make the section the words are in (contentskills_start_job kind "patch"), or the whole video.' }),
});

export const renderTools = [getWords, saveWords, getHistory, listTemplates, createUploadUrl, completeUpload, listFiles, startJob, getJob];
