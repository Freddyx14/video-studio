> **Video Studio has no Brand Studio page.** Wherever this playbook says to open the Studio or share its link, call
> `contentskills_get_brand_studio` and show the week, the styles or the slides in the conversation instead. Where it says
> the user clicks **Set as default**, ask which one they want and call `contentskills_set_default_style`.

# Visual Style Engine (`style/active.json`, Carousel & Video Libraries, Live Brand Studio)

This reference governs how `personal-brand-os` stores a brand's visual identity (including its **locked `@handle`**), organizes reusable **Carousel Styles** and **Video Styles** across all weeks, has crisp PNG carousels drawn by the service, and shows the live 3-tab Brand Studio (a page of the web app) with zero `.html` clutter inside the workspace.

Every file below is in the brand workspace kept by the service: read with `contentskills_read_brand_file`, write with `contentskills_write_brand_file`, list with `contentskills_list_brand_files`, send pictures and clips with `contentskills_create_brand_upload` + `contentskills_complete_brand_upload`.

---

## 1. Handle & Brand Identity Lock (Critical Rule)

Every asset created inside a brand workspace **MUST** use `brand.displayName` and `brand.handle` from THIS user's brand brief (`contentskills_get_brand_brief`; the lines `**Display Name:**` and `**Locked Handle:**`).
- **Never** pull a personal OS username, git user, or unrelated Blotato account handle into slide footers, bios, or video settings.
- Store reusable brand visual assets (avatar, logo, spot illustrations) inside **`style/assets/`** — never buried inside a single week's post folder. The first picture in `style/assets/` is the avatar the Studio shows beside the brand's name.

---

## 2. Clean Brand-Wide `style/` Layout

```text
style/
├── active.json                  # { "carousel": "editorial-paper", "video": "editorial" }
├── assets/                      # Shared avatar, logo, reusable brand marks
├── carousels/
│   └── <slug>/
│       ├── style.json           # Colors, fonts, aspect, graphic style
│       ├── instructions.md      # Human-readable design rules shown in the Carousel styles tab
│       └── slide-01..06.png     # Sample slides for the interactive slide slider
└── videos/
    └── <slug>/
        ├── style.json           # Base theme, colors, caption box, pacing (mirrors the style profile)
        └── instructions.md      # Human-readable editing & caption rules shown in the Video styles tab
```

`style/profile.json` and `style/references/` of the local version are not files here. The video style profile is the user's own setting: `contentskills_get_settings` returns it and `contentskills_save_style` writes it (learnt `prefs[]` always preserved!). A reel's measurements are the outputs of a `style` job in a project.

A `<slug>` takes letters, digits, `-` and `_`. A `carousels/<slug>/` folder named after a starter (`editorial-paper`, `dark-neon`, `bold-creator`) is listed as a style of the user's own only once it has an `instructions.md`. A `videos/<slug>/` folder named after a built-in theme (`editorial`, `glass` …) is shown as that theme "with your brand's changes"; any other name is a video style of the user's own.

### `style/active.json`
Tracks the one default style for each format (users can also flip defaults live with one click, **Set as default**, inside the Studio's **Carousel styles** and **Video styles** tabs):
```json
{
  "carousel": "editorial-paper",
  "video": "editorial"
}
```
Without the file, the defaults are `editorial-paper` and `editorial`.

### `style/carousels/<slug>/style.json` Schema
```json
{
  "id": "warm-editorial",
  "name": "Warm Editorial",
  "description": "Flat warm cream canvas, crisp tangerine highlight blocks, editorial serif + monoline spot art.",
  "brand": {
    "displayName": "Maya Lin",
    "handle": "@mayalin",
    "avatar": "style/assets/avatar.png"
  },
  "carousel": {
    "template": "editorial-paper",
    "aspect": "4:5",
    "graphicStyle": "Warm tangerine (#F29356) hand-drawn monoline spot illustrations on flat warm cream (#F5EFEA) canvas"
  },
  "colors": {
    "paper": "#F5EFEA",
    "ink": "#141414",
    "accent": "#F29356",
    "accent2": "#D97438"
  },
  "fonts": {
    "display": "Baskerville",
    "text": "Montserrat"
  }
}
```

What the renderer and the Studio take from it:
- `brand.displayName` and `brand.handle` are printed in the top bar of every slide (`Your Brand` / `@yourhandle` when missing).
- `carousel.template` is one of `editorial-paper`, `dark-neon`, `bold-creator`. Any other value is drawn as `editorial-paper`.
- `carousel.aspect` is `"4:5"` (1080x1350, the default) or `"1:1"` (1080x1080).
- `colors.paper`, `ink`, `accent`, `accent2`: a hex colour or a plain `rgb()` / `hsl()` value. Anything else is dropped and the template's own colour is used. In `dark-neon` the background is `ink` and the text is `paper`.
- `fonts.display`, `fonts.text`: a plain font name (letters, digits, spaces, `.`, `_`, `-`). A font the service does not have falls back to the template's default face.
- `name` and `description` are the card's title and summary in the Carousel styles tab (without `description`, `carousel.graphicStyle` is shown).

### `style/videos/<slug>/style.json` Schema (100% Compatible With the Style Profile)
```json
{
  "id": "editorial",
  "name": "Editorial Warm",
  "description": "Magazine-inspired talking-head pace with warm cream/tangerine boxed captions.",
  "video": { "baseTheme": "editorial" },
  "colors": {
    "accent": "#F29356",
    "accent2": "#D97438",
    "accent3": "#F5EFEA",
    "ink": "#141414",
    "paper": "#F5EFEA"
  },
  "fonts": { "display": "Baskerville", "text": "Montserrat" },
  "captions": {
    "font": "Montserrat",
    "weight": 700,
    "size": 6.2,
    "case": "none",
    "color": "#F5EFEA",
    "highlight": { "mode": "color", "color": "#F29356" },
    "background": { "mode": "box", "color": "#141414", "opacity": 0.94, "radius": 0.06 },
    "words": 3
  },
  "pace": { "cutsPerSecond": 0.4, "medianShot": 2.0, "textOnScreen": 0.5 }
}
```
`video.baseTheme` must be a theme the service has (`contentskills_list_themes`); otherwise `editorial` is used. A picture or a clip uploaded into the style's folder is its preview in the Video styles tab.

---

## 3. Opening the Live 3-Tab Brand Studio

**Never** generate static `board.html`, `style-picker.html`, or `preview.html` files (the workspace takes only `.md`, `.json`, pictures and clips). The Brand Studio is a page of the web app that reads all workspace files live; `contentskills_get_brand_studio` returns its link, which you give to the user:
- **Weekly Board:** `contentskills_get_brand_studio`
- **Carousel Styles Library:** `contentskills_get_brand_studio`
- **Video Styles Library:** `contentskills_get_brand_studio`

Any change to `post.md`, `slide-*.png`, `video.mp4`, `style/active.json`, `style/carousels/`, or `style/videos/` shows up on the page's **Refresh** — no rebuild needed. There is no local server and no port.

---

## 4. Extracting & Saving a New Carousel Style From Chat or `references/`

When the user attaches reference screenshots in chat (the Studio's **Add a style from references** button sends `Create a carousel style from my reference screenshots`) OR they are already in `references/` and the user asks to create or match a carousel style:
1. If attached in chat, quietly upload those reference images into `references/` first (`contentskills_create_brand_upload {path: "references/<name>.png"}`, PUT the bytes, `contentskills_complete_brand_upload`), then open and visually inspect every image (`contentskills_list_brand_files {prefix: "references"}` gives a link to each). If none has been sent and `references/` is empty, ask for the screenshots: the user attaches them in chat, or adds them with **Add files** at the top of the Studio.
2. Extract hex colors (`paper`, `ink`, `accent`, `accent2`), typography pairing, card/highlight layout, and spot-illustration rules.
3. Create **`style/carousels/<style-slug>/`** containing:
   - `style.json` (tokens + metadata; `carousel.template` is the starter template nearest to the reference)
   - `instructions.md` (clear, human-readable rules covering cover layout, body slides, graphics/illustrations, CTA slide, and dos/don'ts)
   - Sample rendered slides (`slide-01.png` … `slide-NN.png`) so the user can swipe every page type right inside the **Carousel styles** tab: write a sample deck to `style/carousels/<style-slug>/_src/slides.json` and draw it with `contentskills_render_carousel {style: "style/carousels/<style-slug>/style.json", slides: "style/carousels/<style-slug>/_src/slides.json", out: "style/carousels/<style-slug>"}`.
4. Set `"carousel": "<style-slug>"` in **`style/active.json`** (write the whole file, keeping its `"video"` value; and save any shared avatar/logo in `style/assets/`).
5. Call `contentskills_get_brand_studio` and give the user the link.

The style buttons of the tab send: `Update my <slug> carousel style instructions: …` (rewrite `instructions.md`, and `style.json` if tokens change, then redraw the samples), `Create a new carousel variation based on <slug>` (a new `<slug>` folder starting from that style's files), and `Regenerate this week's carousels in my <slug> style` (redraw every carousel post of the latest week with that style's `style.json`).

---

## 5. Rendering Real PNG Carousels Into 1-Folder-Per-Post

Keep each post folder (`weeks/YYYY-MM-DD/01-mon-ig-carousel/`) spotless:
- Only `post.md` + `slide-01.png` … `slide-NN.png` sit at the top of the folder (tuck `slides.json` inside `_src/slides.json`; there is no `preview.html`).
- The service runs the open-source carousel renderer. Do not run a script yourself:
  ```text
  contentskills_render_carousel {
    "style":  "style/carousels/<slug>/style.json",
    "slides": "weeks/YYYY-MM-DD/<day-folder>/_src/slides.json",
    "out":    "weeks/YYYY-MM-DD/<day-folder>"
  }
  ```
  then `contentskills_get_carousel_job {jobId}` every few seconds until `status` is `succeeded` (it lists each slide with a link: look at them) or `failed` (fix what `error` names, write the file again, render again). Both files must already be in the workspace. `out` is a folder under `weeks/` or `style/`. The slides there are replaced, and a shorter deck leaves none of the longer one behind. One carousel is drawn at a time per user.
- For built-in templates (`editorial-paper`, `dark-neon`, `bold-creator`), the style file is `style/carousels/<slug>/style.json` with the `brand` block and `"carousel": {"template": "<slug>"}`; write it if it is not there yet.
- Not available in the hosted service: rendering bespoke HTML/CSS through headless Chrome for a reference-extracted style. Such a style is drawn in its nearest template with its own colours and fonts, following `style/carousels/<slug>/instructions.md` in the wording, slide order and what each slide carries. If you can make the PNGs yourself, upload them as `slide-01.png` … with `contentskills_create_brand_upload`.
- Keep `post.md` lean (~25 lines): Metadata + `## Hook` + `## Caption`. No `## Slides` thumbnail grid: the Weekly board shows the folder's slides itself.
- Give the user the Studio link (`contentskills_get_brand_studio`) so they can swipe their rendered slides immediately.

### `_src/slides.json` Schema
```json
{
  "aspect": "4:5",
  "slides": [
    { "type": "cover", "eyebrow": "DESK MOBILITY", "headline": "Stop buying $800 chairs", "highlight": "$800 chairs", "body": "Your lower back still hurts because of what you do between calls." },
    { "eyebrow": "THE FIX", "number": "01", "headline": "Stand up every 25 minutes", "highlight": "25 minutes", "body": "Two minutes on your feet beats any gadget." },
    { "number": "02", "headline": "Three moves, no equipment", "bullets": ["Hip hinge x 10", "Doorway chest stretch", "Chin tucks x 8"] },
    { "type": "cta", "headline": "Want the 10-minute routine?", "highlight": "10-minute", "body": "Save this for 3 PM.", "ctaBadge": "Comment STRETCH" }
  ]
}
```

- `aspect` (optional): `"4:5"` or `"1:1"`; overrides the style's `carousel.aspect`.
- `slides` must hold at least one slide. Order is the slide order.
- The **first** slide is always drawn as the cover and the **last** as the CTA slide, whatever their `type`; `"type": "cover"` or `"cta"` forces that layout on a slide elsewhere.
- Every key of a slide is optional text:
  - `eyebrow`: a small uppercase label above the headline.
  - `number`: a big accent numeral above the headline (`"01"`); shown on middle slides only.
  - `headline`: the main line (largest on the cover).
  - `highlight`: a piece of the headline to accent, matched as written (case does not matter), first occurrence only. A colour in `editorial-paper` and `dark-neon`, a pill in `bold-creator`.
  - `body`: one paragraph under the headline.
  - `bullets`: an array of short lines drawn as a numbered card. When present, `body` is not drawn.
  - `ctaBadge`: the button-like badge of the CTA slide (`"Comment STRETCH"`); drawn on the CTA slide only.
- Every slide carries the brand's name and handle and `01 / 05` at the top, a progress row at the bottom, and `Swipe →` (`Save & Share` on the CTA slide). Do not write those into the text.
- Keep to the playbook's limits (under 25 words per slide): text is not shrunk to fit.
