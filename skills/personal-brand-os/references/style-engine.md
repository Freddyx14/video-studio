# Visual Style Engine (`style/active.json`, Carousel & Video Libraries, Live Brand Studio)

This reference governs how `personal-brand-os` stores a brand's visual identity (including its **locked `@handle`**), organizes reusable **Carousel Styles** and **Video Styles** across all weeks, renders crisp PNG carousels locally with zero installs, and serves the live 3-tab Brand Studio (`http://localhost:4610/`) with zero `.html` clutter inside the workspace.

---

## 1. Handle & Brand Identity Lock (Critical Rule)

Every asset created inside a brand workspace **MUST** use `brand.displayName` and `brand.handle` from THIS workspace's `brand-brief.md`.
- **Never** pull a personal OS username, git user, or unrelated Blotato account handle into slide footers, bios, or video settings.
- Store reusable brand visual assets (avatar, logo, spot illustrations) inside **`style/assets/`** — never buried inside a single week's post folder.

---

## 2. Clean Brand-Wide `style/` Layout (Coexists Cleanly With ContentSkills)

```text
style/
├── profile.json                 # ContentSkills video profile (auto-synced; learnt prefs[] always preserved!)
├── references/                  # ContentSkills reference-reel analyses
├── active.json                  # { "carousel": "editorial-paper", "video": "editorial" }
├── assets/                      # Shared avatar, logo, reusable brand marks
├── carousels/
│   └── <slug>/
│       ├── style.json           # Colors, fonts, aspect, graphic style
│       ├── instructions.md      # Human-readable design rules shown in the Carousel Styles tab
│       └── slide-01..06.png     # Sample slides for the interactive slide slider
└── videos/
    └── <slug>/
        ├── style.json           # Base theme, colors, caption box, pacing (mirrors profile.json)
        └── instructions.md      # Human-readable editing & caption rules shown in the Video Styles tab
```

### `style/active.json`
Tracks the one default style for each format (users can also flip defaults live with one click inside the Studio's **Carousel Styles** and **Video Styles** tabs):
```json
{
  "carousel": "editorial-paper",
  "video": "editorial"
}
```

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
    "template": "warm-editorial",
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

### `style/videos/<slug>/style.json` Schema (100% Compatible With `style/profile.json`)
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

---

## 3. Opening the Live 3-Tab Brand Studio (`http://localhost:4610/`)

**Never** generate static `board.html`, `style-picker.html`, or `preview.html` files inside the workspace. One lightweight local server (`scripts/open-viewer.mjs`, or `npm run studio`) reads all workspace files live from disk:
- **Weekly Board:** `node skills/personal-brand-os/scripts/open-viewer.mjs --root . --tab week` → `http://localhost:4610/`
- **Carousel Styles Library:** `node skills/personal-brand-os/scripts/open-viewer.mjs --root . --tab carousels` → `http://localhost:4610/#carousels`
- **Video Styles Library:** `node skills/personal-brand-os/scripts/open-viewer.mjs --root . --tab videos` → `http://localhost:4610/#videos`

Any change to `post.md`, `slide-*.png`, `video.mp4`, `style/active.json`, `style/carousels/`, or `style/videos/` shows up immediately on refresh — no rebuild script needed.

---

## 4. Extracting & Saving a New Carousel Style From Chat or `references/`

When the user attaches/drags reference screenshots into chat OR drops them into `references/` and asks to create or match a carousel style:
1. If attached in chat, silently save/copy those reference images into `references/` first, then open and visually inspect every image.
2. Extract hex colors (`paper`, `ink`, `accent`, `accent2`), typography pairing, card/highlight layout, and spot-illustration rules.
3. Create **`style/carousels/<style-slug>/`** containing:
   - `style.json` (tokens + metadata)
   - `instructions.md` (clear, human-readable rules covering cover layout, body slides, graphics/illustrations, CTA slide, and dos/don'ts)
   - Sample rendered slides (`slide-01.png` … `slide-NN.png`) so the user can swipe every page type right inside the **Carousel Styles** tab.
4. Set `"carousel": "<style-slug>"` in **`style/active.json`** (and save any shared avatar/logo in `style/assets/`).
5. Auto-open `http://localhost:4610/#carousels` via `scripts/open-viewer.mjs --root . --tab carousels`.

---

## 5. Rendering Real PNG Carousels Into 1-Folder-Per-Post

Keep each post folder (`weeks/YYYY-MM-DD/01-mon-ig-carousel/`) spotless:
- Only `post.md` + `slide-01.png` … `slide-NN.png` sit at the top of the folder (tuck `slides.json` inside `_src/slides.json`; do not emit `preview.html`).
- For built-in templates (`editorial-paper`, `dark-neon`, `bold-creator`), run:
  ```bash
  node skills/personal-brand-os/scripts/render-carousel.mjs \
    --style ./style/carousels/<slug>/style.json \
    --slides ./weeks/YYYY-MM-DD/<day-folder>/_src/slides.json \
    --out ./weeks/YYYY-MM-DD/<day-folder>
  ```
- For bespoke reference-extracted styles, render matching HTML/CSS via headless Chrome/Chromium (`--user-data-dir=/tmp/...`) following `style/carousels/<slug>/instructions.md`.
- Keep `post.md` lean (~25 lines): Metadata + `## Hook` + `## Slides` (3-column `<img src="./slide-01.png" width="210" />` grid) + `## Caption`.
- Open the live Brand Studio (`scripts/open-viewer.mjs --root . --tab week`) so the user can swipe their rendered slides immediately.
