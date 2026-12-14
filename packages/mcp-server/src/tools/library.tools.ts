import { ThemeManifest } from '@contentskills/api-schema';
import { Type } from 'typebox';
import { defineTool, unwrap } from './tool';

const slug = Type.String({
  description: 'Theme id as a storyboard writes it in "theme", for example "glass", "ui/claude" or "shared".',
});

const manifest = {
  ...ThemeManifest,
  description:
    'The settings this theme changes from its parent; anything left out is inherited. ' +
    'colors: named hex colours. look: surface, ink, dim, line, accent, accent2 (hex), head, body, mono (font names), headWeight (100-900), card, radius. ' +
    'frame: background, headingColor (hex), headingFont. pieceFonts: entries like 800 20px "Inter Tight". fonts: the theme’s font roles where it names them, for example {"head": "Sora"}.',
};

const listThemes = defineTool({
  name: 'contentskills_list_themes',
  title: 'List themes',
  description:
    'Lists every theme a video can use: built-in themes, UI kits (ui/…), the "shared" collection of pieces, effects and sounds every theme can use, and the user’s own themes. ' +
    'Each entry gives its id, a summary of the look and how many items each category holds. Call this before choosing a theme.',
  input: Type.Object({}, { additionalProperties: false }),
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
      categories: Object.fromEntries(theme.categories.map((category) => [category.id, category.count])),
    }));
  },
});

const getTheme = defineTool({
  name: 'contentskills_get_theme',
  title: 'Get a theme',
  description:
    'Returns one theme: its palette, type and frame settings, its composing rules when it has them, and its categories with how to use each in a storyboard. ' +
    'Read this before writing a storyboard in the theme.',
  input: Type.Object({ slug }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.library.getTheme({ params: { slug: input.slug } })),
});

const listItems = defineTool({
  name: 'contentskills_list_library_items',
  title: 'List the items in a theme category',
  description:
    'Lists the items in one category of a theme (overlays, text, effects, transitions, fonts, captions, d3, three, lottie, scenes, panels, hud, sfx, signature, voiceover …): ' +
    'each with the name a storyboard uses for it, what it does and the props it takes. Use search to narrow a long category.',
  input: Type.Object(
    {
      slug,
      category: Type.String({ description: 'Category id from contentskills_get_theme, for example "overlays" or "sfx".' }),
      search: Type.Optional(Type.String({ description: 'Only items whose name, group or description contains this text.' })),
    },
    { additionalProperties: false },
  ),
  readOnly: true,
  run: async (input, { api }) => {
    const { category, items } = unwrap(
      await api.library.listItems({
        params: { slug: input.slug, category: input.category },
        query: input.search ? { search: input.search } : {},
      }),
    );
    return {
      category: { id: category.id, usage: category.usage, groups: category.groups, count: category.count },
      // The name a storyboard uses: the piece ref where there is one, otherwise the id.
      items: items.map((item) => ({
        use: item.ref ?? item.id,
        name: item.name,
        group: item.group,
        description: item.description,
        ...(item.extra ? { extra: item.extra } : {}),
      })),
    };
  },
});

const createTheme = defineTool({
  name: 'contentskills_create_theme',
  title: 'Create a custom theme',
  description:
    'Creates the user’s own theme on top of a built-in theme. It keeps every piece, effect and transition of the parent and changes only the palette, type and frame given here. ' +
    'Use it for a brand look, then write the new id in a storyboard’s "theme". ' +
    'Build on a theme whose "recolorable" is true (see contentskills_list_themes) when the user wants their colours on the theme’s own pieces; on the others only shared pieces, fonts and the frame change.',
  input: Type.Object(
    {
      slug: Type.String({ description: 'New id: 2 to 40 lowercase letters, digits and hyphens, for example "acme-brand".' }),
      extends: Type.String({ description: 'Id of the built-in theme to build on, for example "glass". For a theme made from scratch, "blank": an empty theme with plain colours, a small kit and no pieces, which you then give everything (colours, fonts, a kit, caption styles, pieces, effects, transitions).' }),
      title: Type.String({ description: 'Name shown in the app.' }),
      summary: Type.Optional(Type.String({ description: 'One or two sentences on the look.' })),
      manifest: Type.Optional(manifest),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.library.createTheme({ body: input })),
});

const updateTheme = defineTool({
  name: 'contentskills_update_theme',
  title: 'Update a custom theme',
  description:
    'Changes one of the user’s own themes. When manifest is given it replaces the theme’s own settings as a whole, so send every setting the theme should keep. Built-in themes cannot be changed.',
  input: Type.Object(
    {
      slug,
      title: Type.Optional(Type.String()),
      summary: Type.Optional(Type.Union([Type.String(), Type.Null()])),
      manifest: Type.Optional(manifest),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, ...body }, { api }) =>
    unwrap(await api.library.updateTheme({ params: { slug: themeSlug }, body })),
});

const deleteTheme = defineTool({
  name: 'contentskills_delete_theme',
  title: 'Delete a custom theme',
  description: 'Permanently deletes one of the user’s own themes. Ask the user before calling this.',
  input: Type.Object({ slug }, { additionalProperties: false }),
  readOnly: false,
  destructive: true,
  run: async (input, { api }) => unwrap(await api.library.deleteTheme({ params: { slug: input.slug } })),
});

const addThemeFile = defineTool({
  name: 'contentskills_add_theme_file',
  title: 'Add a font or piece to a custom theme',
  description:
    'Adds a font file (.ttf, .otf, .woff2) to one of the user’s own themes, so its family can be named in the theme’s look and pieceFonts. ' +
    'Where the service allows it, also adds a piece: a .js file following the piece contract (export meta, defaults, mount(el, props) returning {seek(t)}, with seek pure in t), which a storyboard then names as "<category>/<itemId>". ' +
    'Returns an upload link: PUT the file’s bytes to it, then call contentskills_complete_theme_file.',
  input: Type.Object(
    {
      slug,
      kind: Type.Union([Type.Literal('font'), Type.Literal('piece'), Type.Literal('art')], { description: '"art": a painted picture the theme’s pieces show (.png, .jpg or .webp); a piece loads it from "art/<fileName>" in the theme’s folder.' }),
      itemId: Type.String({ description: 'Id for the item: lowercase letters, digits and hyphens.' }),
      name: Type.String({ description: 'A font’s family name exactly as CSS will name it, or a piece’s display name.' }),
      fileName: Type.String({ description: 'The file’s name, for example "Sora-Variable.ttf" or "my-card.js".' }),
      category: Type.Optional(Type.String({ description: 'For a piece: overlays, text, d3, three, scenes, panels or hud.' })),
      description: Type.Optional(Type.String({ description: 'For a piece: what it shows and the props it takes.' })),
      weights: Type.Optional(Type.Array(Type.Integer(), { description: 'For a font: its weight, or lowest and highest for a variable font, for example [100, 900].' })),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, ...body }, { api }) => {
    const { file, upload } = unwrap(await api.library.addThemeFile({ params: { slug: themeSlug }, body }));
    return { fileId: file.id, upload, next: 'PUT the file to upload.url with upload.headers, then call contentskills_complete_theme_file with this fileId.' };
  },
});

const completeThemeFile = defineTool({
  name: 'contentskills_complete_theme_file',
  title: 'Confirm a theme file upload',
  description: 'Confirms that a font or piece sent to its upload link has arrived, making it part of the theme.',
  input: Type.Object({ slug, fileId: Type.String() }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => unwrap(await api.library.completeThemeFile({ params: { slug: input.slug, id: input.fileId } })),
});

const savePiece = defineTool({
  name: 'contentskills_save_piece',
  title: 'Write a piece for a custom theme',
  description:
    'Adds or replaces a piece you wrote, in one of the user’s own themes: one graphic a storyboard can show, named "<category>/<itemId>". ' +
    'A piece is one ES module, drawn at 1080x1920: `export const meta = {duration}` (seconds); optional `export const defaults = {...}` with everything a storyboard may override (all text, data, colours, positions); ' +
    '`export function mount(el, props)` builds DOM/SVG/canvas inside el and returns `{seek(t)}`. seek(t) must be a pure function of t (seconds): set every animated value from t, never from timers, requestAnimationFrame or Math.random, because frames are drawn out of order. ' +
    'It may import the theme’s kit (`../../kit.js`) and the shared vendor libraries (d3, three, lottie) the way the theme’s own pieces do: read one first with the skill "building-a-theme". ' +
    'Keep text inside the safe zone (x 35-1045, y 220-1470). Then use it in a storyboard and draw stills to see it.',
  input: Type.Object(
    {
      slug,
      category: Type.String({ description: 'overlays (see-through, over footage), text, d3, three, scenes (full-frame, for faceless shots), panels or hud.' }),
      itemId: Type.String({ description: 'Id: lowercase letters, digits and hyphens, for example "price-card".' }),
      name: Type.String({ description: 'Display name.' }),
      description: Type.String({ description: 'What it shows and the props it takes; other agents choose pieces by this.' }),
      code: Type.String({ description: 'The whole module source.' }),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, ...body }, { api }) => {
    const file = unwrap(await api.library.saveThemeCode({ params: { slug: themeSlug }, body: { kind: 'piece', ...body } }));
    return { saved: `${file.category}/${file.itemId}`, bytes: file.bytes, next: 'Use it in a storyboard whose theme is this one, then run a "stills" job and look at the picture.' };
  },
});

const saveShader = defineTool({
  name: 'contentskills_save_shader',
  title: 'Write a shader transition for a custom theme',
  description:
    'Adds or replaces a transition you wrote in GLSL, in one of the user’s own themes. A storyboard then names it like any transition: {"transition": {"name": "<itemId>", "seconds": 0.4}} on a shot, or in a footage storyboard’s "transitions". ' +
    'Write only `vec3 transition(vec2 uv) { … }` and any helper functions before it (GLSL 3.30; no #version, no main). It returns the colour of pixel uv (0..1, origin bottom-left) and must be a pure function of its inputs. ' +
    'Available: `progress` (0 = the outgoing frame, 1 = the incoming), `resolution` (pixels), `ratio` (width/height), `seed`; `getA(uv)` and `getB(uv)` (the two frames, edges clamp); `inside(uv)` (1 inside the frame); ' +
    '`ease(x)`, `bell(x)` (0 at both ends, 1 in the middle), `luma(c)`, `hash(cell)`, `hash2(cell)`, `vnoise(p)`, `PI`; and the parent theme’s own helpers and colour constants. ' +
    'It must return getA at progress 0 and getB at progress 1. Keep loops short and bounded: a shader that takes too long fails the job.',
  input: Type.Object(
    {
      slug,
      itemId: Type.String({ description: 'Id: lowercase letters, digits and underscores, for example "ink_wipe".' }),
      name: Type.String({ description: 'Display name.' }),
      description: Type.String({ description: 'What the transition looks like.' }),
      code: Type.String({ description: 'The GLSL source.' }),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, ...body }, { api }) => {
    const file = unwrap(await api.library.saveThemeCode({ params: { slug: themeSlug }, body: { kind: 'shader', ...body } }));
    return { saved: file.itemId, bytes: file.bytes, next: 'Name it as a shot’s transition in a storyboard whose theme is this one. A shader is compiled when the video is made; a compile error fails that job with the message.' };
  },
});

const listMusic = defineTool({
  name: 'contentskills_list_music',
  title: 'List the user’s music beds',
  description:
    'Lists the user’s own music beds (none ship with the library). Put one under the voice with "music": {"name": "<slug>", "start": <beatAt>, "gain": -12, "duck": 7} in the storyboard: start = seconds into the track, gain = dB against the speaking level, duck = dB it dips during speech.',
  input: Type.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.music.list()).beds.map(({ slug: id, name, beatAt, seconds, mood, status }) => ({ slug: id, name, beatAt, seconds, mood, status })),
});

const addMusic = defineTool({
  name: 'contentskills_add_music',
  title: 'Add a music bed',
  description:
    'Adds a track the user has the right to use as a music bed. Returns an upload link: PUT the file’s bytes to it with the given headers, then call contentskills_complete_music. Only add a file the user gave you for this.',
  input: Type.Object(
    {
      slug: Type.String({ description: 'Id a storyboard will name: lowercase letters, digits, hyphens or underscores.' }),
      name: Type.String({ description: 'Display name.' }),
      fileName: Type.String({ description: 'The file’s name: .mp3, .wav or .m4a.' }),
      beatAt: Type.Optional(Type.Number({ description: 'Seconds into the track where its main beat lands.' })),
      seconds: Type.Optional(Type.Number({ description: 'Length of the track in seconds.' })),
      mood: Type.Optional(Type.String({ description: 'A few words on its mood, for choosing between beds.' })),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async (input, { api }) => {
    const { bed, upload } = unwrap(await api.music.add({ body: input }));
    return { id: bed.id, upload, next: 'PUT the file to upload.url with upload.headers, then call contentskills_complete_music with this id.' };
  },
});

const completeMusic = defineTool({
  name: 'contentskills_complete_music',
  title: 'Confirm a music bed upload',
  description: 'Confirms that a music bed sent to its upload link has arrived, making it usable in storyboards.',
  input: Type.Object({ id: Type.String({ description: 'The id from contentskills_add_music.' }) }, { additionalProperties: false }),
  readOnly: false,
  run: async (input, { api }) => {
    const bed = unwrap(await api.music.complete({ params: { id: input.id } }));
    return { slug: bed.slug, status: bed.status, use: `"music": {"name": "${bed.slug}"}` };
  },
});

const saveLottie = defineTool({
  name: 'contentskills_save_lottie',
  title: 'Add a Lottie animation to a custom theme',
  description:
    'Adds or replaces a Lottie animation in one of the user’s own themes (a theme folder’s lottie/animations/<id>.json). A storyboard names it as a piece: {"piece": "lottie/<itemId>"}. The JSON needs "fr", "ip", "op" and "layers"; "meta": {"loop": true} marks a seamless loop and "meta": {"background": "#…"} gives it a ground.',
  input: Type.Object(
    { slug, itemId: Type.String({ description: 'Id: lowercase letters, digits and hyphens.' }), name: Type.String({ description: 'Display name.' }), description: Type.Optional(Type.String()), code: Type.String({ description: 'The animation, as JSON text (up to 600 KB).' }) },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, ...body }, { api }) => {
    const file = unwrap(await api.library.saveThemeCode({ params: { slug: themeSlug }, body: { kind: 'lottie', ...body } }));
    return { saved: `lottie/${file.itemId}`, bytes: file.bytes };
  },
});

const saveThemeKit = defineTool({
  name: 'contentskills_save_theme_kit',
  title: 'Give a custom theme its own kit or caption styles',
  description:
    'Replaces, in one of the user’s own themes, either its kit ("kit": the theme’s kit.js, which its pieces import as "../../kit.js": colours, type and drawing helpers) or its caption styles ("captions": captions/styles.js, which must `export const styles = [{id, name, font, description, css, …}]`). ' +
    'The parent theme’s file is used until one is saved. Write the whole file: the parent’s own pieces import the kit too, so keep every name they use (read the playbook building-a-theme first). A storyboard picks a caption style by its id: "captions": "<id>". ' +
    'The ids are read from the text, so write each as plain text (in the style, or as what a helper is called with), in the list itself or in a styles.push({…}) on a line of its own (not in a loop, a condition or a function), and add "backed": true to a style that draws its own box or outline, so it is allowed over a bright picture (a style that keeps one of the parent’s ids keeps the parent’s "backed"; say "backed": false if yours has no box). Your list takes the place of the parent’s: to keep those too, import {styles as parent} from "/library/themes/<parent>/captions/styles.js" and start the list with ...parent. ' +
    'The caption styles file is also read on the machine that makes the video, not only in the browser, so "captions" works when ContentSkills runs on the user’s own computer; a shared service refuses it and says so (use one of the parent theme’s caption styles there). A kit works everywhere custom code does.',
  input: Type.Object(
    { slug, kind: Type.Union([Type.Literal('kit'), Type.Literal('captions')]), code: Type.String({ description: 'The whole JavaScript module (up to 300 KB).' }) },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, kind, code }, { api }) => {
    const file = unwrap(await api.library.saveThemeCode({ params: { slug: themeSlug }, body: { kind, itemId: kind === 'kit' ? 'kit' : 'styles', name: kind === 'kit' ? 'Kit' : 'Caption styles', code } }));
    return { saved: file.kind, bytes: file.bytes, ...(file.defines ? { names: file.defines } : {}), next: 'Draw a scene that uses it (contentskills_start_job kind "stills" or "frames") and look at the result.' };
  },
});

const saveThemePython = defineTool({
  name: 'contentskills_save_theme_python',
  title: 'Give a custom theme its own Python effects or transitions file',
  description:
    'Saves, in one of the user’s own themes, the Python file a built-in theme folder has: "effects" is effects/theme_effects.py, which defines EFFECTS = {"name": fn(img, progress, amount, frame, seed) -> img} (BGR uint8, amount 0..1, pure in its arguments: seed any noise from (seed, frame)); ' +
    '"transitions" is transitions/theme_transitions.py, which defines PALETTE (the theme’s backdrop, edge and glow colours for the shared transitions) and, for transitions of its own, PIXEL = {"name": fragment GLSL} and VERTEX = {"name": mesh spec}. ' +
    'Write the whole file: it takes the place of the parent theme’s. Read the parent’s first with contentskills_read_library_file ("themes/<parent>/effects/theme_effects.py") and the engine’s contract in "_shared/effects_engine.py" or "_shared/shader_transitions.py". ' +
    'List every name the file defines in "items": a storyboard may then use them ({"look": {"name": "<id>"}}, an effect in a shot, a transition by name), and the checker knows them. ' +
    'Python runs on the machine that makes the video, so this works when ContentSkills runs on the user’s own computer; a shared service refuses it and says so. For a transition that is only a fragment shader, contentskills_save_shader works everywhere.',
  input: Type.Object(
    {
      slug,
      kind: Type.Union([Type.Literal('effects'), Type.Literal('transitions')]),
      code: Type.String({ description: 'The whole Python file (up to 300 KB).' }),
      items: Type.Array(
        Type.Object(
          { id: Type.String({ description: 'The name as a storyboard writes it: lowercase letters, digits and underscores.' }), name: Type.Optional(Type.String()), description: Type.Optional(Type.String()) },
          { additionalProperties: false },
        ),
        { description: 'Every effect or transition the file defines. May be empty for a transitions file that only sets PALETTE.' },
      ),
    },
    { additionalProperties: false },
  ),
  readOnly: false,
  run: async ({ slug: themeSlug, kind, code, items }, { api }) => {
    const file = unwrap(
      await api.library.saveThemeCode({ params: { slug: themeSlug }, body: { kind, itemId: kind === 'effects' ? 'theme_effects' : 'theme_transitions', name: kind === 'effects' ? 'Effects (Python)' : 'Transitions (Python)', code, items } }),
    );
    return {
      saved: file.kind,
      bytes: file.bytes,
      names: items.map((item) => item.id),
      next: 'Use one in a storyboard of a project in this theme and make a draft (contentskills_start_job kind "make" with "draft": true, or "frames" for a few frames): a Python error shows in the job’s log.',
    };
  },
});

const readSource = defineTool({
  name: 'contentskills_read_library_file',
  title: 'Read a source file of the built-in library',
  description:
    'Reads one source file of the built-in library, as you would open it in the open-source repo before writing a piece: a theme’s kit ("themes/<theme>/kit.js"), one of its pieces ("themes/<theme>/<category>/pieces/<id>.js"), its caption styles ("themes/<theme>/captions/styles.js"), its rules ("themes/<theme>/RULES.md"), a shared piece ("_shared/common/overlays/pieces/<id>.js") or helper ("_shared/…"). Read the parent theme’s kit and a piece like yours before saving a piece, a kit or caption styles of your own.',
  input: Type.Object({ path: Type.String({ description: 'The path inside the library.' }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.library.readSource({ query: { path: input.path } })),
});

const listThemeFiles = defineTool({
  name: 'contentskills_list_theme_files',
  title: 'List what a custom theme holds',
  description: 'Lists the files of one of the user’s own themes: its fonts, pieces, shaders, animations, art, and whether it has a kit or caption styles of its own. Each has an id for contentskills_get_theme_code and contentskills_delete_theme_file.',
  input: Type.Object({ slug }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => unwrap(await api.library.listThemeFiles({ params: { slug: input.slug } })).files.map(({ id, kind, category, itemId, name, bytes, status }) => ({ id, kind, category, itemId, name, bytes, status })),
});

const getThemeCode = defineTool({
  name: 'contentskills_get_theme_code',
  title: 'Read back code saved in a custom theme',
  description: 'The source of a piece, shader, kit, caption styles or animation saved in one of the user’s own themes, to change it and save it again.',
  input: Type.Object({ slug, id: Type.String({ description: 'The file’s id, from contentskills_list_theme_files.' }) }, { additionalProperties: false }),
  readOnly: true,
  run: async (input, { api }) => {
    const { file, code } = unwrap(await api.library.readThemeCode({ params: { slug: input.slug, id: input.id } }));
    return { kind: file.kind, category: file.category, itemId: file.itemId, name: file.name, code };
  },
});

const deleteThemeFile = defineTool({
  name: 'contentskills_delete_theme_file',
  title: 'Remove a file from a custom theme',
  description: 'Removes one file from one of the user’s own themes (a font, piece, shader, animation, picture, or its own kit or caption styles, after which the parent theme’s are used again). A storyboard that names a removed piece stops passing the check.',
  input: Type.Object({ slug, id: Type.String({ description: 'The file’s id, from contentskills_list_theme_files.' }) }, { additionalProperties: false }),
  readOnly: false,
  destructive: true,
  run: async (input, { api }) => unwrap(await api.library.deleteThemeFile({ params: { slug: input.slug, id: input.id } })),
});

export const libraryTools = [readSource, saveThemePython, listThemeFiles, getThemeCode, deleteThemeFile, listMusic, addMusic, completeMusic, listThemes, getTheme, listItems, createTheme, updateTheme, deleteTheme, addThemeFile, completeThemeFile, savePiece, saveShader, saveLottie, saveThemeKit];
