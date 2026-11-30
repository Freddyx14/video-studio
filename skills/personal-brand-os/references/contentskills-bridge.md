# Video Editing, Styles & Animation Bridge (ContentSkills)

Use this reference whenever the user triggers **Mode 4** — browsing `Open my video styles`, dragging a raw clip into chat (or dropping it into `raw-videos/`), asking to generate a video from a script in `post.md`, cloning a reference reel from `references/`, or saving a finished video into a weekly post folder.

---

## 1. Locate ContentSkills Video Pipeline

Check these locations quietly (never print messy shell errors to the user):
1. Current workspace: `./skills/make-video/SKILL.md` (and `./.tools/`)
2. Standard home install (when running as a plugin in an external brand folder): `~/contentskills/skills/make-video/SKILL.md` (and `~/contentskills/.tools/`)

- **Installed & ready:** Both `skills/make-video/SKILL.md` AND `.tools/` exist → go straight to **Path A**.
- **Repo present without `.tools/`:** Note that one-time `npm run setup` (~1.5 GB) hasn't finished yet and ask if they want to run it now.
- **Not installed yet (external folder only):** Go to **Path B**.

---

## 2. ContentSkills' Built-In Video Themes (All Listed in the Studio's `Video Styles` Tab)

| Theme | Look & Vibe | Best Carousel Pairing |
| :--- | :--- | :--- |
| `editorial` | Magazine page: daylight paper, serif + italic accent, hairline rules | `editorial-paper` |
| `minimal` | Quiet near-black canvas, one object, one crisp line | `editorial-paper` / `dark-neon` |
| `modern` | Fast charcoal opener, bold type, high-energy default | `dark-neon` / `bold-creator` |
| `glass` | Frosted glass cards, rounded UI overlays, clean modern look | `dark-neon` |
| `futuristic` | Sci-fi cyan line-work, corner brackets, mono readouts | `dark-neon` |
| `comic` | Print comic: primary colors, halftone dots, thick ink borders | `bold-creator` |
| `gta6` | Coastal sunset angled panels, inked outlines, punchy color | `bold-creator` |
| `fashion` | Footage carries everything, one short crisp white word at a time | `editorial-paper` |
| `lifestyle` | Warm natural tones, relaxed creator storytelling | `editorial-paper` |
| `lines-of-light` | Dark cinematic glow streaks and light leaks | `dark-neon` |
| `historical` | Documentary storytelling with warm vintage texture | `editorial-paper` |
| `horror` | High-tension dark thriller cuts and dramatic grade | `dark-neon` |
| `grunge` | Raw textured paper grain, torn-edge accents, contrarian hot takes | `bold-creator` |
| `psychedelic` | UV blacklight poster look, neon cyan rimmed type, magenta glow | `dark-neon` / `bold-creator` |

---

## 3. Path A — ContentSkills Video Engine Is Ready

### Step A1: Sync THIS Brand's Identity & Active Video Style Safely
Before opening or writing any video storyboard:
1. Read `brand-brief.md`, `style/active.json`, and `style/videos/<active-video>/style.json` (if present).
2. Fill in **`me.name`**, **`me.handle`** and **`me.keyword`** in `settings/user.json` only where they are empty. A value the user already set there stays (as do the `audio`, `captions`, and `style` keys); ask before replacing one.
3. Merge `colors`, `fonts`, `captions`, and `pace` from the active video style into `style/profile.json` (**preserving** existing learnt `prefs[]`!). A profile that was not written by Brand OS is first copied to `style/profile.before-brand-os.json`.
*(Clicking **Set as Default** in the Brand Studio's **Video Styles** tab performs this safe merge automatically.)*

### Step A2: Visual Video Editor & Effects Gallery
- Users can jump straight into the ContentSkills video dashboard (`npm run link` / usually `http://localhost:4600/dashboard/`) anytime from the **Video Styles** tab in Brand Studio (`http://localhost:4610/#videos`).
- When they pick or save a style, record it in `style/active.json` (`"video": "<slug>"`) and save any custom rules in `style/videos/<slug>/` (`style.json` + `instructions.md`).

### Step A3: Pick the Exact Video Workflow (`skills/make-video/SKILL.md`)
Read `skills/make-video/SKILL.md` and run the matching path:

1. **Talking-Head Clip Edit (dragged into chat or in `raw-videos/<clip>.mp4`):**
   - If the user dragged or attached a video file directly into chat, silently copy it into `raw-videos/` first so the workspace stays organized without asking them to move files manually.
   - Use ContentSkills' **Footage edit** workflow (`npm run cut` → `npm run footage` → `plan.json` → `storyboard.json`): cut dead air, transcribe locally, apply the active video style + synced `style/profile.json` captions/colors, add relevant motion graphics/3D/charts/SFX.
2. **Script-to-Video / Faceless Short (`Make Tuesday's video`):**
   - Pull the spoken script from `weeks/YYYY-MM-DD/<day-folder>/post.md`.
   - Use ContentSkills' **Shot storyboard** workflow (`"shots": [...]`) with local free voiceover + active video theme + synced brand colors.
3. **Reference Reel Cloning (`references/<ref>.mp4` or URL):**
   - Run `npm run style -- from <ref-video>`, save the extracted `style.json` + plain-English `instructions.md` into `style/videos/<slug>/`, and set `"video": "<slug>"` in `style/active.json` so it appears inside the **Video Styles** tab.

### Step A4: Visual Storyboard Gate → 1-Step Chat Approval OR Browser Render → Save Into the Post Folder
- Always get the real URL from `npm run link <project>` (usually `http://localhost:4600/pipeline/storyboard/?project=<name>`), stop at the storyboard, AND give the user this crisp plain-English choice:
  > **Your storyboard is open!**
  > 1. Want to tweak a scene? Leave a note on that scene (or tell me in chat).
  > 2. Like it? Just reply **"Approved — render and save it to `<Day>`'s post"** right here in chat *(renders in ~1 min and drops the finished video straight onto your Weekly Board)* — **or** click **Approve → Make my video** in the browser and come back and say **"Save my finished video to `<Day>`'s post."**
- **Path 1 (Chat approval — 1 step):** Run `npm run approve <name>` → `npm run make <name>` (following `skills/quality-check/SKILL.md` until PASS), then copy `projects/<name>/out/cut.mp4` into `weeks/YYYY-MM-DD/<day-folder>/video.mp4`.
- **Path 2 (Browser-rendered save):** If `projects/<name>/out/final.mp4` or `out/cut.mp4` already exists, do **not** re-render — copy it straight into `weeks/YYYY-MM-DD/<day-folder>/video.mp4`.
- Update that day's `post.md` (`**Status:** Video Ready ✓`, `**Video:** [video.mp4](./video.mp4)`) and `weeks/YYYY-MM-DD/calendar.md`.
- Open the live Brand Studio so they can play the video right inside their Weekly Board:
  ```bash
  node skills/personal-brand-os/scripts/open-viewer.mjs --root . --tab week
  ```
- Prompt the user: *"Your edited video is live on your Weekly Board (`http://localhost:4610/`). Ready to schedule it with Blotato? Say **Schedule it**."*

---

## 4. Path B — ContentSkills Not Set Up Yet (External Plugin Folder Only)

Never crash or hide the one-time setup time. Tell the user clearly:

> **Ready to edit your video with ContentSkills' 13 themes & 100+ graphic effects?**
> Local video editing uses Blotato's free open-source video studio (**`blotato/contentskills`**) — it runs locally on your computer with zero rendering credits.
>
> First-time setup is a **one-time ~1.5 GB download** (takes ~5–10 minutes once, then fast forever).
>
> Want me to set it up now? Reply **yes** (or type `setup https://github.com/blotato/contentskills`).
