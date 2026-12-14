# Building a theme

A theme is one unified visual style. Everything a video shows — text effects, footage overlays,
diagrams, 3D, Lottie accents, captions, effects — comes from a single theme, so it all matches.

In the hosted service the built-in themes cannot be changed and nothing can be added to the library
itself. What a user (through their agent) can build is a **custom theme**: it extends one built-in
theme, keeps every piece, effect, transition, caption style and font of that parent, and adds its own
settings (palette, type, frame), fonts, pieces, shader transitions, Lottie animations and painted art,
and may replace the kit and the caption styles with its own. This is the checklist for
making one. Before you start, read the parent with `contentskills_get_theme {slug}` (its `manifest`,
its `rules`, its categories) and a few categories with `contentskills_list_library_items {slug,
category}`; `contentskills_list_themes` lists every theme and says which are `recolorable`. Also read
the skill `reference` (storyboard formats) and `video-rules` with `contentskills_get_skill`.

Read before you write:
`contentskills_read_library_file {path}` returns the source of a built-in piece
(`themes/<theme>/<category>/pieces/<id>.js`), a theme's kit (`themes/<theme>/kit.js`), its caption
styles and the shared files; `contentskills_get_theme_code` returns what you saved to one of the
user's own themes. Each built-in piece's props are also in its description
(`contentskills_list_library_items`). The Python engines are readable the same way
(`_shared/effects_engine.py`, `_shared/shader_transitions.py`, `themes/<theme>/effects/theme_effects.py`).

**Two kinds of theme.** A *private* theme is the user's own: it lives in their data, only they see it, and it is
what this guide makes with the `contentskills_…` tools. A *base* theme is a folder in this repository's
`library/themes/`, shipped to everyone, added by pull request (`CONTRIBUTING.md`, "Adding a base theme"). A private
theme can become a base theme: with ContentSkills running on the user's computer, `npm run theme:export -- <slug>`
writes it out as `library/themes/<slug>/`. The same split holds for what a theme contains: a piece, effect,
transition or caption style saved to a private theme is private; one added to a folder under `library/` is for everyone.

## Ground rules

- **Original work in a genre.** A reference shows the look to aim for: palette, texture, shapes,
  type, rhythm of motion. Never reproduce its specific words, layouts, logos, characters or assets,
  and never download art made by someone else. Pieces are drawn in code (SVG, canvas, shaders).
- **Painted art is original, and code does the rest.** See "Painted art" below. Code does all the
  lettering and all the motion.
- **One kit.** Each built-in theme has one drawing kit (`kit.js` at the top of the theme; `hud.js` in
  `futuristic`) holding its colours, fonts, textures and shape helpers. Every piece of the theme
  draws with it. A custom theme uses its parent's kit until it is given one of its own
  (`contentskills_save_theme_kit`, see "A kit and caption styles of your own"). If your pieces disagree
  about what the theme looks like, put the shared values in the theme's settings (`colors`, `look`),
  not in each piece.
- **The piece contract.** One ES module per piece: `export const meta = {duration, live?, loop?}`,
  optional `export const defaults = {...}` (everything a storyboard may override: all text, data,
  colours, positions), `export function mount(el, props) -> {seek(t)}`. `seek(t)` is a pure
  function of `t`: no timers, CSS animations or transitions, `Math.random`, `Date.now`. Seeded
  hashes only. D3 v7 is `window.d3` for `overlays`, `text`, `d3`, `panels` and `hud`; Three.js r160
  core (no addons) is `window.THREE` for `three`. `scenes` gets neither.
- **No fake facts.** Sample data is labelled illustrative. Sample text is generic.
- **Look at everything.** A piece that runs without errors can still be unreadable or off-style.

`mount` is called as `mount(el, {...defaults, ...props}, {look, theme})`. The third argument is
optional to use: `look` is the theme's `look` as it renders (`surface`, `ink`, `dim`, `line`,
`accent`, `accent2`, `head`, `headWeight`, `body`, `mono`, `card`, `radius`), with the custom theme's
values laid over the parent's. A piece that draws with `look` follows the theme's settings without a kit.
The theme's fonts, and every entry of `pieceFonts`, are loaded before `mount` runs, so text can be
measured there.

A small overlay that follows the contract and needs no kit:

```js
// A label that slides in under a rule. Props: text, x, y (left end of the rule), w, life.
export const meta = {duration: 3, live: true};
export const defaults = {text: 'Sample label', x: 120, y: 1300, w: 520};

const clamp = x => Math.max(0, Math.min(1, x));
const span = (t, start, length) => clamp((t - start) / length);
const ease = x => 1 - Math.pow(1 - clamp(x), 3);

export function mount(el, props = defaults, {look} = {}) {
  const p = {...defaults, ...props}, d3 = window.d3;
  const svg = d3.select(el).append('svg').attr('viewBox', '0 0 1080 1920').attr('preserveAspectRatio', 'xMidYMid slice');
  const g = svg.append('g');
  const rule = g.append('rect').attr('x', p.x).attr('y', p.y).attr('height', 6).attr('fill', look?.accent ?? '#ff5a1f');
  const text = g.append('text').attr('x', p.x).attr('y', p.y + 64).attr('fill', look?.ink ?? '#f5f5f2')
    .attr('font-family', look?.head ?? 'Montserrat').attr('font-weight', look?.headWeight ?? 800).attr('font-size', 48).text(p.text);
  return {
    seek(t) {
      const out = p.life ? ease(span(t, p.life - .3, .3)) : 0;   // animate out before its time ends
      rule.attr('width', p.w * ease(span(t, 0, .5)));
      text.attr('opacity', ease(span(t, .25, .4))).attr('transform', `translate(0 ${20 * (1 - ease(span(t, .25, .4)))})`);
      g.attr('opacity', 1 - out);
    },
  };
}
```

## What a theme holds, and what a custom theme can change

A built-in theme is a folder, `library/themes/<theme>/`. For a job, the worker gives a custom theme a
folder of its own: a copy of the parent's whole folder, with the custom theme's settings laid over its
`theme.json` and its own fonts, pieces, shaders, Lottie animations, art, kit and caption styles put in place. So everything in the table exists in
a custom theme; the last column says what you can add or change. The minimums are what a built-in theme
ships, so that is what a custom theme starts with.

| Path | Contents | Minimum | In a custom theme |
| --- | --- | --- | --- |
| `theme.json` | THE single source of truth. `id`, `title`, `summary`, `categories` (in the order below), `pieceFonts`, `colors` (roles, never hexes in pieces), `fonts` (roles), optional `series`, `radius`, `glow`, `ease`, plus `look` and `frame` (the few values the app reads; keep them in step with `colors`). `kit.js` and the python effects read this one file | | `title` and `summary`, and in `manifest`: `colors`, `look`, `frame`, `fonts`, `pieceFonts` (see "Settings"). Everything else is the parent's |
| `kit.js` | the drawing kit | | The parent's, until you save your own (`contentskills_save_theme_kit`, kind `"kit"`). Your pieces may import it |
| `overlays/` | see-through graphics for footage, 1080×1920, `"over": true` in the catalog. Positions are props; defaults keep the middle of the frame (the face) clear; `props.life` makes them animate out before their time ends | 12 | Add your own pieces |
| `text/` | text effects — the same set in every theme so storyboards can switch themes. Title cards (`"tall": true`, must work from 1000×1000 square to 1080×1920): `headline-slam`, `split-stack`, `marquee-wall`, `statement`, `big-number`, `quote-card`, `agenda`, `versus`, `chapter`, `countdown`, `end-card`. Overlays (`"over": true`): `keyword-slam`, `highlight-swipe`, `lower-third`, `side-text`, `marquee-band`, `corner-labels`, `pip-frame`, `sticker` | all 19 | Add your own pieces. A piece saved under one of these ids replaces the parent's in this theme: keep its props |
| `effects/` | the theme's own effects (`EFFECTS = {name: fn(img, progress, amount, frame, seed) -> img}` in Python) and effects from the shared engine | 6 own | The parent's only |
| `transitions/` | the theme's own transitions plus a selection from the shared shader transitions that suits the theme | 8 | Add your own shader transitions (pixel GLSL) |
| `transitions/theme_transitions.py` | `PALETTE` (the theme's backdrop, edge and glow colours for the shared transitions, plus its own colour names), and `PIXEL = {name: fragment GLSL}` / `VERTEX = {name: mesh spec}` for transitions only this theme has, written with the shared engine's helpers. Deterministic: hashes of cell ids and `seed` only | 6 own | Your shaders join `PIXEL`. `PALETTE` and `VERTEX` are the parent's |
| `fonts/` | `files/*.ttf` with licence texts, `catalog.json`. Open licences only | 10 | Add your own font files |
| `captions/` | caption styles | 5 | The parent's, until you save your own `captions/styles.js` (`contentskills_save_theme_kit`, kind `"captions"`) |
| `d3/` | diagrams on 1000×1000 cards; support `clear: true` | 10 | Add your own pieces |
| `three/` | 3D scenes | 6 | Add your own pieces |
| `lottie/` | Lottie animations | 10 | Add your own (`contentskills_save_lottie`) |
| `art/` | optional: original painted images (see "Painted art") | | Add your own pictures (`contentskills_add_theme_file`, kind `"art"`) |
| `borumi/` | optional: Borumi editor compositions (see "Borumi compositions") | | Not used |

Category order in a theme: `overlays`, `text`, `effects`, `transitions`, `fonts`, `captions`,
`voiceover`, `d3`, `three`, `lottie`. (`voiceover` is shared.) A custom piece may join `overlays`,
`text`, `d3`, `three`, `scenes` (full-frame, for faceless shots), `panels` or `hud`, whether or not the
parent has that category. You do not write catalogs: the name and description you give a piece, font or
shader become its catalog entry (in the group "Yours"), in the shape `{id, name, group, piece:
"<category>/<id>", description}`.

**Python effects and transitions of its own.** `contentskills_save_theme_python {slug, kind, code, items}` gives
the theme the Python file a base theme folder has, replacing the parent's:

- `kind: "effects"` is `effects/theme_effects.py`: `EFFECTS = {"name": fn(img, progress, amount, frame, seed) -> img}`
  (BGR uint8, `amount` 0..1). Every effect is a pure function of its arguments: seed any noise from `(seed, frame)`.
- `kind: "transitions"` is `transitions/theme_transitions.py`: `PALETTE` (the backdrop, edge and glow colours the
  shared transitions use), and for transitions of its own `PIXEL = {"name": fragment GLSL}` and
  `VERTEX = {"name": mesh spec}`. The parent's catalog still lists the parent's transitions, so start from the
  parent's file (`contentskills_read_library_file`) and add to it; a file that drops a name a storyboard uses fails
  at render.
- `items` lists every name the file defines (`[{id, name?, description?}]`); those are what a storyboard may write
  and what the checker knows.

Python runs on the machine that makes the video. It works when ContentSkills runs on the user's own computer; a
shared service refuses it with a message that says so (there, use `contentskills_save_shader` for a transition).
A Python error shows in the job's log: make a half-size video (`kind: "make", scale: 0.5`) to try it.

## Making the custom theme

0. **Build on a look, or start from scratch.** `extends` names the base theme the new theme starts as. Any built-in
   look gives its pieces, effects and transitions to change and add to. `"extends": "blank"` is the from-scratch
   path: Blank is an empty theme (plain colours, Inter, one caption set, the shared transitions, a small kit that
   reads `theme.json`, and no scenes). A theme started from it owes everything: set `look`, `colors` and `fonts` in
   its manifest, save a kit (`contentskills_save_theme_kit`; read `themes/blank/kit.js` first: `stage`, `h`, `set`,
   `span`, `ease`, `C`, `F`), caption styles, and every scene and overlay it will use. The shared library still
   works in it from the start.
1. **Create it.** `contentskills_create_theme {slug, extends, title, summary?, manifest?}`. `slug` is 2
   to 40 lowercase letters, digits and hyphens, and not the id of a built-in theme. `extends` is a
   built-in theme (not a UI kit `ui/…`, not `shared`, not another custom theme). Build on a theme whose
   `recolorable` is true when the user wants their colours on the theme's own pieces: its kit reads
   `theme.json`. On the others the kit carries its palette in code, so only shared pieces, fonts, the
   frame and your own pieces change.
2. **Change it.** `contentskills_update_theme {slug, title?, summary?, manifest?}`. A `manifest` given
   here replaces the theme's own settings as a whole: send every setting it should keep.
   `contentskills_get_theme` returns `overrides` (only what this theme changes) and `manifest` (as it
   renders, with the parent's filled in).
3. **Use it.** Write the slug in a storyboard's `"theme"`.
4. **Delete it** with `contentskills_delete_theme {slug}`, only after asking the user. It cannot be undone.

Limits: 50 themes per user, and 40 files of its own (fonts, pieces, shaders, Lottie animations, art, the kit
and the caption styles together) per theme.

### Settings (`manifest`)

Only these keys; anything left out is inherited. Any other key is refused (`"twoTone" is not a theme setting.`).

- `colors`: named hex colours, at most 24. Names are short words such as `accent`. These are the
  roles the parent's kit and effects read: keep the parent's names (see its `manifest.colors`) and
  change the values.
- `look`: `surface`, `ink`, `dim`, `line`, `accent`, `accent2` (hex); `head`, `body`, `mono` (font
  family names); `headWeight` (100 to 900, in hundreds); `card`; `radius` (0 to 200). Keep it in step
  with `colors`.
- `frame`: `background`, `headingColor` (hex), `headingFont`.
- `fonts`: the theme's font roles where the parent names them, for example `{"head": "Sora"}`.
- `pieceFonts`: at most 16 entries like `800 20px "Inter Tight"`. These are loaded before any piece
  mounts. This list replaces the parent's as a whole, so repeat the parent's entries your theme still
  draws with and add one for each weight of your own fonts that a piece measures.

### Fonts

`contentskills_add_theme_file {slug, kind: "font", itemId, name, fileName, weights?}`, where `name` is
the family exactly as CSS will name it, `fileName` ends in `.ttf`, `.otf` or `.woff2`, and `weights` is
the weight, or lowest and highest for a variable font (`[100, 900]`). It returns an upload link: PUT
the file's bytes to `upload.url` with `upload.headers`, then `contentskills_complete_theme_file {slug,
fileId}`. Up to 8 MB a file. A variable font is declared across 100 to 900 only when its file name
contains `Variable` (`Sora-Variable.ttf`); otherwise it is declared at the first weight given.
Then name the family in `look`, `frame.headingFont`, `fonts` and `pieceFonts`. Open licences only, or
a font the user holds the licence for; never a font taken from somewhere else.

### Pieces

Where the service allows custom code. If it does not, the tools answer `Adding your own pieces and
shaders is switched off on this service. Fonts, colours and frame can still be changed.` and a custom
theme is settings, fonts and art only (a kit, caption styles and Lottie animations count as code).

- **Write it:** `contentskills_save_piece {slug, category, itemId, name, description, code}`. `code`
  is the whole module, up to 300 KB. `itemId` is lowercase letters, digits and hyphens. Saving the
  same category and id again replaces the piece. The `description` says what it shows and the props
  it takes; other agents choose pieces by it.
- **Or upload a `.js` file:** `contentskills_add_theme_file {slug, kind: "piece", category, itemId,
  name, fileName, description?}`, PUT the bytes, then `contentskills_complete_theme_file`. This cannot
  replace an existing id; use `contentskills_save_piece` for that.
- A piece is refused unless it exports `meta` and `mount` (`A piece exports mount(el, props), which
  returns {seek(t)}.`). That is a first look only; drawing it is the real test.
- **Where it lands:** `<your theme>/<category>/pieces/<itemId>.js`, beside the parent's pieces. So it
  may import the parent's kit by relative path, `../../kit.js` (`../../hud.js` on `futuristic`), and a
  sibling piece of the same category as `./<id>.js`. The kit it gets reads the custom theme's
  `theme.json`, so on a recolorable parent it draws with your colours. Import nothing by web address.
- A storyboard names it `<category>/<itemId>`, in a storyboard whose `"theme"` is this theme.
- A piece with the id of one of the parent's replaces it in this theme only.
- Removing one piece, font or shader: the user does it on the theme's page in the Library. There is
  no tool for it.

Everything in "Ground rules" holds: the same loader runs your piece and the built-in ones. Keep text
inside the safe zone (x 35–1045, y 220–1470) of the 1080×1920 frame.

### Shader transitions

Where custom code is allowed. `contentskills_save_shader {slug, itemId, name, description, code}`;
`itemId` is lowercase letters, digits and underscores and starts with a letter (`ink_wipe`), `code` is
up to 40 KB. Saving the same id again replaces it.

- Write only `vec3 transition(vec2 uv) { … }` and any helper functions before it (GLSL 3.30). Leave
  out `#version`, `#extension`, `#include` and `main()`: the engine supplies them, and a shader that
  brings its own is refused.
- It returns the colour of pixel `uv` (0..1, origin bottom-left). Available: `progress` (0 = the
  outgoing frame, 1 = the incoming), `resolution` (pixels), `ratio` (width/height), `seed`;
  `getA(uv)` and `getB(uv)` (the two frames, edges clamp); `inside(uv)` (1 inside the frame);
  `ease(x)`, `bell(x)` (0 at both ends, 1 in the middle), `luma(c)`, `hash(cell)`, `hash2(cell)`,
  `vnoise(p)`, `PI`; and the parent theme's own helpers and colour constants.
- Deterministic: hashes of cell ids and `seed` only. It must return `getA` at progress 0 and `getB`
  at progress 1. Keep loops short and bounded: a shader that takes too long fails the job.
- It lands in `<your theme>/transitions/custom/<itemId>.glsl` and joins the theme's `PIXEL`
  transitions. A storyboard names it like any transition: `{"transition": {"name": "<itemId>",
  "seconds": 0.4}}` on a shot, or in a footage storyboard's `"transitions"`.
- It is compiled when the video is made; a compile error fails that job with the message.

### A kit and caption styles of your own

Where custom code is allowed. `contentskills_save_theme_kit {slug, kind, code}`; `code` is the whole
JavaScript module, up to 300 KB. Saving again replaces it; until one is saved the parent's file is used.

- `kind: "kit"` is the theme's `kit.js`, which its pieces import as `../../kit.js`. The parent's own
  pieces import it too, so keep every name they use, and remember no tool returns the parent's kit
  (see the top of this file): safest on a theme whose pieces are mostly yours. It lands at `kit.js`,
  also on `futuristic`, whose own pieces draw with `hud.js`.
- `kind: "captions"` is `captions/styles.js`. It must `export const styles = [{id, name, font,
  description, css, …}]`. A storyboard picks a style by its id: `"captions": "<id>"`. It replaces the
  parent's list as a whole, so keep the entries the user's storyboards name: `import {styles as parent}
  from "/library/themes/<parent>/captions/styles.js"` and `[...parent, {…}]` keeps them all. The ids are
  read from the text when the file is saved (it is not run for that), so write each as plain text: in
  the style, or as what a helper is called with (`boxed("my-box", …)`). What the text does not settle
  is refused, with the line: a style added in a loop, a condition or a function (add one with
  `styles.push({…})` as a line of its own), an id held by a name that is given a new value later, an
  id written before a `...spread` that cannot be read, a helper that returns in more than one place.
  A style that draws its own box or outline says `backed: true`, as in a built-in theme's catalog, so
  it is allowed over a bright picture. A style that keeps an id of the parent's keeps the parent's
  `backed` (a copy of the parent's file loses nothing); if you take its box away, say `backed: false`.
  The save returns the ids it read, and `contentskills_list_library_items {category:
  "captions"}` lists them. Unlike the kit, this file is also read on the machine that makes the
  video (to learn which phrase is on screen), not only in the browser: it is taken when ContentSkills
  runs on the user's own computer, and a shared service refuses it with the reason, as it does the
  theme's Python. There, use one of the parent's caption styles.
- Then draw a scene that uses it (`stills` or `frames`) and look.

### Lottie animations

Where custom code is allowed. `contentskills_save_lottie {slug, itemId, name, description?, code}`: `code`
is the animation as JSON text, up to 600 KB, with `fr`, `ip`, `op` and `layers`. `"meta": {"loop":
true}` marks a seamless loop and `"meta": {"background": "#…"}` gives it a ground. It lands in
`<your theme>/lottie/animations/<itemId>.json` and a storyboard names it as a piece: `{"piece":
"lottie/<itemId>"}`.

## Two-tone text (`"twoTone"`)

A title that crosses a pale wall and a dark jumper can flip colour with the picture behind it. A theme opts in from its `theme.json`:

```json
"twoTone": {"ink": {"marker": "#FF00FF", "bright": "ink", "dark": "surface"}}
```

A piece draws that text in the marker colour (a flag colour nothing else in the theme uses; the kit exports it, `twoToneInk()` in
`editorial`'s kit). The compositor then turns every marker pixel into `bright` where the footage behind it is bright and `dark`
where it is dark. Colours are a hex or the name of one of the theme's `colors`. A theme without `"twoTone"` is never touched.

Not available in the hosted service: setting `"twoTone"` on a custom theme. It is inherited: a custom theme has it exactly when
its parent does (look for `twoTone` in the parent's `manifest` from `contentskills_get_theme`). On such a parent your own pieces
may draw text in the marker colour too, and changing the `colors` it names (`ink`, `surface`) changes what the text flips to.

## Painted art (`art/`)

For themes whose look is painted rather than drawn. The rule: the image model paints, code animates
and draws the letters. A built-in theme may ship images it generated itself in `art/`, and a custom
theme built on it keeps them.

A custom theme takes pictures of its own: `contentskills_add_theme_file {slug, kind: "art", itemId,
name, fileName}` (`.png`, `.jpg`, `.jpeg` or `.webp`, up to 8 MB), PUT the bytes to the upload link,
then `contentskills_complete_theme_file`. It is served at `art/<fileName>` in the theme's folder (no
subfolders), so a piece loads it from there (`../../art/<fileName>` from the piece's own file). A
picture for one video only is uploaded into the project instead (`contentskills_create_upload_url
{name, …}`, then `contentskills_complete_upload`). The same conditions apply to any picture you bring:

- **Original only.** Every image is generated for this use. Nothing taken from the web, a stock
  site, a game, a film or another artist's work.
- **Clean prompts.** No real people, no logos or brand names, no named characters, no "in the style
  of <living artist>". No text inside the image; all words are drawn in code.
- **Provenance.** Keep, for every image, its role, aspect, size, the full prompt, the model used and
  the date, and tell the user.
- **Every frame shape.** Backgrounds come in each aspect the video needs: 16×9 and 9×16 (square
  frames centre-crop the tall one). Do not stretch, and do not crop a wide painting to tall if it
  loses the subject; generate a tall version. Cutouts (transparent PNGs) work at any shape and are
  placed by code.
- **Calm centre.** Backgrounds keep a darker, quieter area where text and the speaker go.
- **Weight.** Backgrounds are JPEG, at most 2560 px on the long side. Cutouts are PNG with alpha,
  trimmed to their content.
- **Still props.** Text, colours of the lettering, positions and timing stay props. The painted
  palette is fixed, so the theme's colours are chosen to match the art, not the other way round.

## Borumi compositions (`borumi/`)

Not available in the hosted service: Borumi compositions. In the open-source library a theme may
carry versions of its graphics for the Borumi editor; they are a separate engine from the pieces above
(no `mount`/`seek`, no D3 or Three.js), the pipeline never loads them, and a custom theme cannot hold
them. Build the graphic as a piece instead.

## A theme that restyles another (`"extends"`)

This is what every custom theme is. When a new theme is an existing theme drawn with different
settings, do not copy its pieces: `contentskills_create_theme` with `extends: "<parent>"`, and give it
only its own settings, fonts and the pieces that really differ. A piece it does not have is the
parent's file, loaded at the child's address, so its `../../kit.js` import picks up the kit that reads
the child's `theme.json`. Among the built-in themes, glass extends fashion this way, with a kit of its
own; a custom theme restyles through `colors`, `look`, `frame`, fonts and replaced pieces first, and
may bring a kit of its own too (`contentskills_save_theme_kit`).

A piece that shows a person's name, handle or call to action takes it from the user's settings: write
`handle: '{me.handle}'` (or `{me.name}`, `{me.role}`, `{me.keyword}`) in `defaults`, never a real name.
The values are the user's (`contentskills_get_settings`).

## Demos

- A project `<theme>-demo` (`contentskills_create_project {name, storyboard}`): a shot storyboard in
  the custom theme, 5 shots, 2–3 candidates each marked usable, with transitions. A candidate may be
  just a full-frame `background` title card. Use every piece and shader you added at least once.
- A talking-head project in the theme, if the user has footage: upload their take
  (`contentskills_create_upload_url`), prepare it (`contentskills_start_job` kind `"cut"`, then
  `"footage"`), then author overlays, text effects, zooms, effects and transitions timed to the words
  (`contentskills_get_words`), with graphics kept off the face. Not available in the hosted service:
  the sample talking-head clip and its `words.json`; there is no footage unless the user uploads some.
- The theme trial writes such a storyboard from a plain script: create a project named
  `trial-<theme>` and start `contentskills_start_job {name: "trial-<theme>", kind: "trial", theme:
  "<theme>", script: ["one spoken line per shot", …]}` (without `script`, a five-line sample), then
  `voice`, `stills` or `make` on it as usual. Not available in the hosted service: the trial on
  a custom theme. It takes the classic built-in themes only (the job names them when it refuses);
  for a custom theme, write the demo storyboard yourself.
- `contentskills_start_job {name, kind: "make"}` must succeed on both. It needs the user's approval
  first: only the user approves, on the project page. Send the `reviewUrl` and stop.

## Checking

Not available in the hosted service: opening one piece on its own in a headless browser
(`stage.html`), at a window size and time of your choosing. An agent checks a piece by drawing it in a
project; the user sees a custom theme's pieces playing live on the theme's page in the Library.

- Put the piece in a storyboard whose `"theme"` is the custom theme and save it
  (`contentskills_save_storyboard`, which runs the check and returns its problems). Then
  `contentskills_start_job {name, kind: "stills"}` (one picture per shot), or for a talking-head
  project `kind: "frames"` with `mode: "scenes"`, or `mode: "moments"` with `seconds: [...]` to see
  chosen moments. Call `contentskills_get_job {jobId}` until it finishes and open every picture in `outputs`.
- Overlays: look at them over footage or a picture, not alone. Title cards must work from
  1000×1000 square to 1080×1920: check each frame shape the user's videos use.
- Props: set them where the storyboard uses the piece. Try long and short text.
- A piece that throws fails the job: read `error` and `log`. A black WebGL frame usually means a
  shader failed to compile. The workers draw with a software renderer, where lines that pass behind
  the camera can vanish.
- Look at every piece at 2–3 moments (`frames` with `moments`, or shots that hold the piece for
  different lengths), at frames across every transition you wrote, at frames from both demo videos,
  and at `contentskills_list_library_items` for each category you added to (every item present, in
  the group "Yours"). Ask the user to open the theme in the Library and say whether anything fails to play.
- Put the reference and your pieces side by side and judge honestly whether a stranger would say
  they belong to the same style. If not, fix the theme's settings (`colors`, `look`, fonts), not
  individual pieces.
- Existing projects in the theme must still draw: after changing a theme a project uses, run
  `stills` on it again and look.

## Reference elements are inspiration only

When the owner points at an element (the Library, a screenshot, a reel), use it only to get the direction, then design our own visuals with the theme's kit and settings. Never copy layout, text, numbers or assets. For `modern`: rounded corners, soft glow, eased motion; the library is being redesigned to this because the first pieces were too basic.
