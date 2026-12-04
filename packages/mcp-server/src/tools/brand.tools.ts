import { Type } from 'typebox';
import { defineTool, unwrap } from './tool';

const PATHS =
  'Paths are those of the personal-brand-os playbook: "weeks/<monday>/calendar.md", "weeks/<monday>/01-mon-ig-carousel/post.md" and its "slide-01.png", ' +
  '"style/active.json", "style/carousels/<slug>/style.json" and "instructions.md", "style/videos/<slug>/…", "style/assets/avatar.png", "references/…", "raw-videos/…".';

const listFiles = defineTool({
  name: 'contentskills_list_brand_files',
  title: 'List the brand workspace',
  description: `Lists the files of the user’s brand workspace (the Personal Brand OS folder), optionally under one folder. Each has a link to read it. ${PATHS}`,
  input: Type.Object({ prefix: Type.Optional(Type.String({ description: 'A folder or file, for example "weeks/2026-11-30" or "style/carousels".' })) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.brand.listFiles({ query: input.prefix ? { prefix: input.prefix } : {} })).files.map(({ path, bytes, status, url }) => ({ path, bytes, status, url })),
});

const readFile = defineTool({
  name: 'contentskills_read_brand_file',
  title: 'Read a brand workspace file',
  description: 'Reads one text file (.md or .json) of the brand workspace. The brand brief itself is read with contentskills_get_brand_brief.',
  input: Type.Object({ path: Type.String({ description: 'For example "weeks/2026-11-30/calendar.md".' }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.brand.readText({ query: { path: input.path } })),
});

const writeFile = defineTool({
  name: 'contentskills_write_brand_file',
  title: 'Write a brand workspace file',
  description: `Writes (or replaces) one text file (.md or .json) of the brand workspace: a week’s calendar, a post, a style and its instructions, the active styles. ${PATHS} The user sees the result in their Brand Studio at once.`,
  input: Type.Object({ path: Type.String({ description: 'Where the file goes, ending in .md or .json.' }), text: Type.String({ description: 'The whole file.' }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const file = unwrap(await api.brand.writeText({ body: input }));
    return { path: file.path, bytes: file.bytes, next: 'When the week or style is ready, call contentskills_open_brand_studio and give the user the link.' };
  },
});

const upload = defineTool({
  name: 'contentskills_create_brand_upload',
  title: 'Upload a picture or clip to the brand workspace',
  description:
    'Returns a link to send one picture or clip into the brand workspace: a carousel slide ("weeks/<monday>/<post>/slide-01.png"), a post’s video ("…/video.mp4"), a style’s sample slide, the avatar, a reference or a raw clip. PUT the bytes to upload.url with upload.headers, then call contentskills_complete_brand_upload.',
  input: Type.Object({ path: Type.String({ description: 'Where the file goes, ending in .png, .jpg, .jpeg, .webp, .mp4, .mov or .webm.' }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const { file, upload: target } = unwrap(await api.brand.createUpload({ body: input }));
    return { id: file.id, upload: target, next: 'PUT the bytes, then call contentskills_complete_brand_upload with this id.' };
  },
});

const completeUpload = defineTool({
  name: 'contentskills_complete_brand_upload',
  title: 'Confirm a brand workspace upload',
  description: 'Confirms that a file sent to its upload link has arrived, so the Brand Studio shows it.',
  input: Type.Object({ id: Type.String({ description: 'The id from contentskills_create_brand_upload.' }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const file = unwrap(await api.brand.completeUpload({ params: { id: input.id } }));
    return { path: file.path, status: file.status, bytes: file.bytes };
  },
});

const removeFiles = defineTool({
  name: 'contentskills_delete_brand_files',
  title: 'Delete brand workspace files',
  description: 'Deletes one file of the brand workspace, or everything under a folder (a post, a week, a style). This cannot be undone: only when the user asked.',
  input: Type.Object({ prefix: Type.String({ description: 'The file or folder, for example "weeks/2026-11-30/03-wed-x-thread".' }) }, { additionalProperties: false }),
  readOnly: false,
  destructive: true,
  run: async (input, { api }) => unwrap(await api.brand.removeFiles({ query: { prefix: input.prefix } })),
});

const openStudio = defineTool({
  name: 'contentskills_open_brand_studio',
  title: 'Open the Brand Studio',
  description:
    'Where the playbook says to open the Studio ("Open my studio", "Open my board", "Open my carousel styles", "Open my video styles"; node …/open-viewer.mjs): returns the page of the web app that shows the live 3-tab Brand Studio. Give the user this link.',
  input: Type.Object({ tab: Type.Optional(Type.Union([Type.Literal('week'), Type.Literal('carousels'), Type.Literal('videos')], { description: 'Which board to open on. Default: week.' })) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { webUrl }) => ({ url: `${webUrl}/studio${input.tab ? `#${input.tab}` : ''}`, next: 'Give the user this link. It reads the workspace live: no rebuild is needed after a change.' }),
});

const renderCarousel = defineTool({
  name: 'contentskills_render_carousel',
  title: 'Render a carousel',
  description:
    'Where the playbook runs "node …/render-carousel.mjs --style … --slides … --out …": draws a carousel’s slides on the service, from a style.json and a slides.json already written to the brand workspace, into a post folder as slide-01.png, slide-02.png … (replacing the slides there). Returns a job id; poll contentskills_get_carousel_job until it has succeeded.',
  input: Type.Object(
    {
      style: Type.String({ description: 'The style file, for example "style/carousels/warm-paper/style.json".' }),
      slides: Type.String({ description: 'The slides file, for example "weeks/2026-11-30/01-mon-ig-carousel/_src/slides.json".' }),
      out: Type.String({ description: 'The post folder the PNGs go to, for example "weeks/2026-11-30/01-mon-ig-carousel".' }),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async (input, { api }) => {
    const job = unwrap(await api.brand.renderCarousel({ body: input }));
    return { jobId: job.id, status: job.status, next: 'Call contentskills_get_carousel_job with this id every few seconds until status is "succeeded" or "failed".' };
  },
});

const carouselJob = defineTool({
  name: 'contentskills_get_carousel_job',
  title: 'Check a carousel render',
  description: 'How a carousel render is going. When it has succeeded, lists the slides with links to look at each one: look at them before telling the user they are ready.',
  input: Type.Object({ jobId: Type.String({ description: 'The id from contentskills_render_carousel.' }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api, webUrl }) => {
    const job = unwrap(await api.brand.carouselJob({ params: { id: input.jobId } }));
    return {
      status: job.status,
      step: job.step,
      error: job.error,
      slides: job.slides.map(({ path, url }) => ({ path, url })),
      ...(job.status === 'succeeded' ? { next: `Look at the slides, then give the user their board: ${webUrl}/studio` } : job.status === 'failed' ? { next: 'Fix what the error names in style.json or slides.json, write the file again and render again.' } : {}),
    };
  },
});

const setDefaultStyle = defineTool({
  name: 'contentskills_set_default_style',
  title: 'Set the default carousel or video style',
  description:
    'What "Set as default" does in the Brand Studio: makes a carousel style or a video style the default (style/active.json). A default video style also becomes the user’s style profile for videos, with their name and handle from the brand brief where they have none yet. Only when the user chose it.',
  input: Type.Object({ kind: Type.Union([Type.Literal('carousel'), Type.Literal('video')]), id: Type.String({ description: 'The style’s id: a saved style’s folder name, a starter carousel style, or a theme.' }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.brand.setDefault({ body: input })),
});

const getStudio = defineTool({
  name: 'contentskills_get_brand_studio',
  title: 'Read the Brand Studio',
  description: 'The Brand Studio as the user sees it: the weeks and their posts (with which have slides or a video), the saved and starter carousel styles, the video styles, and which are the defaults.',
  input: Type.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => {
    const studio = unwrap(await api.brand.studioData());
    return {
      brand: studio.brand,
      active: studio.active,
      weeks: studio.weeks.map((week) => ({ id: week.id, label: week.label, posts: week.posts.map(({ folder, title, dateLabel, platform, format, status, slides, video }) => ({ folder, title, dateLabel, platform, format, status, slides: slides.length, video: Boolean(video) })) })),
      carouselStyles: [...studio.carouselStyles.custom.map(({ id, label, isDefault }) => ({ id, label, isDefault })), ...studio.carouselStyles.builtin.map(({ id, label, isDefault }) => ({ id, label, isDefault, starter: true }))],
      videoStyles: [...studio.videoStyles.custom.map(({ id, label, baseTheme, isDefault }) => ({ id, label, baseTheme, isDefault })), ...studio.videoStyles.themes.map(({ id, label, isDefault, isCustomized }) => ({ id, label, isDefault, theme: true, isCustomized }))],
    };
  },
});

const copyFromProject = defineTool({
  name: 'contentskills_copy_to_brand',
  title: 'Copy a project file into the brand workspace',
  description:
    'Copies a file of a video project into the brand workspace, on the service: the finished video into a post’s folder ("weeks/<monday>/<post>/video.mp4"), or a still as a picture. Where the playbook copies projects/<name>/out/cut.mp4 into the post folder.',
  input: Type.Object(
    {
      project: Type.String({ description: 'The project’s name.' }),
      file: Type.String({ description: 'The file in the project, for example "out/cut.mp4" or "out/final.mp4".' }),
      to: Type.String({ description: 'Where it goes in the brand workspace, for example "weeks/2026-11-30/06-sat-tiktok-video/video.mp4".' }),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async (input, { api }) => {
    const file = unwrap(await api.brand.copyFromProject({ body: input }));
    return { path: file.path, bytes: file.bytes };
  },
});

const copyToProject = defineTool({
  name: 'contentskills_copy_from_brand',
  title: 'Copy a brand workspace file into a project',
  description:
    'Copies a picture or clip of the brand workspace into a video project, on the service, so it can be edited there: a raw clip the user added ("raw-videos/take.mp4") becomes the project’s "raw/take.mp4" for a "cut" job; a reference or a picture becomes "assets/…".',
  input: Type.Object(
    {
      file: Type.String({ description: 'The file in the brand workspace, for example "raw-videos/take.mp4".' }),
      project: Type.String({ description: 'The project’s name (create it first with contentskills_create_project).' }),
      to: Type.String({ description: 'Where it goes in the project: under "raw/" for a take to cut, or "assets/".' }),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.brand.copyToProject({ body: input })),
});

export const brandTools = [copyToProject, getStudio, setDefaultStyle, copyFromProject, renderCarousel, carouselJob, listFiles, readFile, writeFile, upload, completeUpload, removeFiles, openStudio];
