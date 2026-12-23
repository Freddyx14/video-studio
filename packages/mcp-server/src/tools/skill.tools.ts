import { Type } from 'typebox';
import { defineTool, ToolError, unwrap } from './tool';

const WRITING = `How to follow this playbook in ContentSkills:
- "brand-brief.md" is the user's brand brief. Read it with contentskills_get_brand_brief and save it with contentskills_save_brand_brief; never write a file.
- Another skill it names (post-writer, viral-hooks, post-grader …) is fetched with contentskills_get_skill.
- Ask the user its questions in the conversation.

`;

// The video playbooks were written for the local command line. Each command has a hosted tool.
const VIDEO = `How to follow this playbook in ContentSkills (hosted). It was written for a local checkout; here nothing runs on the user's machine. Wherever it names a command or a file, use the tool beside it:
- projects/<name>/storyboard.json, plan.json: read with contentskills_get_project; write with contentskills_create_project or contentskills_save_storyboard (both run "npm run check" and return its problems or the running order).
- npm run stills | sketch | make | cut | footage | patch | undo | trim | voice | template | clip | style: contentskills_start_job with that kind, then contentskills_get_job until it finishes. The quality check runs at the end of "make" and "stills"; its report is in the job's log and in out/qa.json (contentskills_list_files).
- npm run approve: there is no tool. Only the user approves, on the project page the save tool links to. Send the link and stop.
- npm run link / the storyboard page / the review page: the project page link ("reviewUrl").
- npm run review, review.json: contentskills_list_notes and contentskills_update_note.
- npm run mark: the user marks candidates in the live preview on the project page; or set "status" and "pick" in the storyboard yourself.
- library/…, the dashboard, catalog.json files: contentskills_list_themes, contentskills_get_theme, contentskills_list_library_items.
- settings/user.json: contentskills_get_settings and contentskills_update_settings. style/profile.json (npm run style -- use / learn / set / show): contentskills_get_settings returns it, contentskills_save_style writes it. A storyboard uses it with "style": "profile". Reference styles (style/references/<name>, npm run style -- from <file or link> --name / use / show): job kind "style" with "reel" or "url" and "styleName", then contentskills_list_styles, contentskills_save_reference_style, contentskills_use_style; a storyboard may name one with "style": "<name>".
- npm run frames: contentskills_start_job kind "frames" (mode "scenes", "strip", or "moments" with seconds). npm run make -- --section: kind "preview" with "section". npm run cut -- --list / --drop / --keep / --sounds: kind "cut" with "list", "drop", "keep", "sounds". npm run undo with no id (the history): contentskills_get_history.
- node pipeline/lean-make.mjs: contentskills_start_job kind "lean". npm run make -- --qa-warn: kind "make" with "qaWarn": true.
- npm run transcribe: kind "transcribe" with "file" (and "replaceWords": true to re-transcribe after a cut). npm run qa: kind "qa" ("preview": true for --preview). Editing words.json: contentskills_get_words and contentskills_save_words.
- npm run cut -- --relevel / --gap / --pad-end …: kind "cut" with "relevel", "gap", "padEnd", "padIn", "padOut", "tight", "lufs". npm run footage -- --uncut: kind "footage" with "uncut": true and "video". npm run voice -- --from … --shot/--accept/--list: kind "voice" with "recording" and "shots", "accept", "list".
- npm run combine -- --partial / --all: kind "combine". npm run theme-test -- <theme> --script …: kind "trial" with "theme" and "script" on a project named "trial-<theme>". npm run voice -- --list-elevenlabs: kind "voice" with "listElevenLabs": true.
- npm run pace: contentskills_start_job kind "pace" with "file". npm run make -- --scale 0.5: kind "make" with "scale": 0.5.
- npm run watch and its hook: with the studio command, run "listen <project>" in the background after sending the user a link, and the notes they send arrive in the chat. Without it, call contentskills_list_notes when they come back.
- A file on the user's computer (a raw take, pictures, a recording): contentskills_create_upload_url, then refer to it as projects/<name>/<path>.
- A new theme or piece: contentskills_create_theme and contentskills_add_theme_file. Building pieces into a built-in theme, build-storyboard scripts, npm run setup and anything under .tools/ do not apply here.
- Another skill it names: contentskills_get_skill. A file it names beside itself: contentskills_get_skill_file.

`;

const LOCAL = `How to follow this playbook with ContentSkills (hosted). This one runs on the user's own machine, with their own keys and at their own cost: use your shell there as the playbook says. Its scripts and recipe files are fetched with contentskills_get_skill_file; save the scripts to a working folder before running them. Bring a finished picture or clip into a project with contentskills_create_upload_url. Parts that open a local viewer do not exist here; show results in the conversation instead.

`;

const BRAND = `How to follow this playbook with ContentSkills (hosted). There is no folder on the user's machine: the brand workspace is kept by this service. The web app has no page for it: show the user what you made in the conversation.
- Reading and writing workspace files (weeks/, style/, references/, raw-videos/): contentskills_list_brand_files, contentskills_read_brand_file, contentskills_write_brand_file, contentskills_delete_brand_files. Same paths as the playbook, without a leading "./".
- brand-brief.md: contentskills_get_brand_brief and contentskills_save_brand_brief.
- Pictures and clips (carousel slides, a post's video.mp4, an avatar, references): contentskills_create_brand_upload, then contentskills_complete_brand_upload. Carousel slides are drawn by the service: write style.json and slides.json with contentskills_write_brand_file, then contentskills_render_carousel (the playbook's render-carousel.mjs, same --style, --slides and --out) and contentskills_get_carousel_job. Do not run the script yourself.
- "node …/open-viewer.mjs", "Open my studio/board/carousel styles/video styles": there is no such page. Summarise contentskills_get_brand_studio in the conversation instead.
- Video creation and editing: the make-video playbook's tools here (contentskills_create_project and the rest). contentskills_set_default_style sets the user's style profile; do not write style/profile.json or settings/user.json.
- Scheduling, Comment-to-DM and analytics: the Blotato connector, as the playbook says.

`;

/** Prepended to every skill: where the local version's commands, files and sibling skills are found here. */
export const prefaceFor = (kind: 'writing' | 'video' | 'local', id?: string, ported = false) => (ported ? '' : id === 'personal-brand-os' ? BRAND : kind === 'writing' ? WRITING : kind === 'video' ? VIDEO : LOCAL);

const listSkills = defineTool({
  name: 'contentskills_list_skills',
  title: 'List skills',
  description:
    'Lists the playbooks. Video: "make-video" (the full method for a faceless or talking-head video), "video-rules" (the standing rules: visual plan, pacing, safe zone, approval), "reference" (every storyboard key), "quality-check". There is none per look: a look is a theme, and contentskills_get_theme returns its rules. ' +
    'Writing: a brand brief, what to post, writing and grading a post, hooks from 100 proven frameworks, repurposing. Local: AI-generated footage and the brand studio, which run on the user’s machine. ' +
    'Before the first video in a conversation, read "make-video" and "video-rules". When the user asks for any of the others, fetch it with contentskills_get_skill and follow it.',
  input: Type.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.library.listSkills()).skills,
});

const getSkill = defineTool({
  name: 'contentskills_get_skill',
  title: 'Get a skill',
  description: 'Returns one playbook in full, with a note on how its steps map to the tools here, and the names of any recipe or script files it comes with. Follow it step by step.',
  input: Type.Object({ id: Type.String({ description: 'Skill id from contentskills_list_skills, for example "post-writer".' }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => {
    const found = await api.library.getSkill({ params: { id: input.id } });
    // A look is a theme, not a playbook: an agent asked for "the collage skill" is sent to the theme, which holds its rules.
    if (!found.ok && found.status === 404 && (await api.library.getTheme({ params: { slug: input.id } })).ok) {
      throw new ToolError(
        `"${input.id}" is a theme, not a playbook. Read its rules with contentskills_get_theme {"slug": "${input.id}"}; the method for every theme is in the playbooks "make-video" and "video-rules".`,
      );
    }
    const skill = unwrap(found);
    return { id: skill.id, playbook: prefaceFor(skill.kind, skill.id, skill.ported) + skill.body, files: skill.files.map((file) => file.path) };
  },
});

const getBrandBrief = defineTool({
  name: 'contentskills_get_brand_brief',
  title: 'Get the brand brief',
  description: 'Returns the user’s brand brief (what they sell, who buys, the action they want, their voice and strong opinion), or null if they have not written one. The writing skills read this first.',
  input: Type.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.settings.getBrandBrief()),
});

const saveBrandBrief = defineTool({
  name: 'contentskills_save_brand_brief',
  title: 'Save the brand brief',
  description: 'Saves the user’s brand brief as Markdown, replacing the one before. Write it with the brand-brief skill, from the user’s own answers.',
  input: Type.Object({ brief: Type.String({ description: 'The whole brief, in Markdown.' }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.settings.updateBrandBrief({ body: { brief: input.brief } })),
});

const getSkillFile = defineTool({
  name: 'contentskills_get_skill_file',
  title: 'Get a file a skill refers to',
  description: 'Returns one of the files a playbook comes with: a model recipe, a preset, a script, a reference page.',
  input: Type.Object({ id: Type.String({ description: 'Skill id.' }), path: Type.String({ description: 'A path from the "files" list of contentskills_get_skill, for example "models/nano-banana-2.md".' }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.library.getSkillFile({ params: { id: input.id }, query: { path: input.path } })),
});

export const skillTools = [listSkills, getSkill, getSkillFile, getBrandBrief, saveBrandBrief];
