> **Video Studio has no Brand Studio page.** Wherever this playbook says to open the Studio or share its link, call
> `contentskills_get_brand_studio` and show the week, the styles or the slides in the conversation instead. Where it says
> the user clicks **Set as default**, ask which one they want and call `contentskills_set_default_style`.

# Video Editing, Styles & Animation Bridge (ContentSkills)

Use this reference whenever the user triggers **Mode 4** — browsing `Open my video styles`, sending a raw clip in chat (or one already in `raw-videos/`), asking to generate a video from a script in `post.md`, cloning a reference reel, or saving a finished video into a weekly post folder.

---

## 1. Locate ContentSkills Video Pipeline

Nothing to locate and nothing to install: the video pipeline runs on this service, behind the same tools as the brand workspace. Its playbooks are `contentskills_get_skill {id: "make-video"}` and `contentskills_get_skill {id: "video-rules"}`; read both before the first video. There is no one-time setup download and no "Path B".

A video is a **project** (`contentskills_create_project`), separate from the brand workspace. Files do not move between the two by themselves: a clip in `raw-videos/` has to be uploaded into the project, and a finished video is copied into the post folder with `contentskills_copy_to_brand` (Step A4).

---

## 2. ContentSkills' Built-In Video Themes (All Listed in the Studio's `Video styles` Tab)

| Theme | Look & Vibe | Best Carousel Pairing |
| :--- | :--- | :--- |
| `editorial` | Magazine page: daylight paper, serif + italic accent, hairline rules | `editorial-paper` |
| `minimal` | Quiet near-black canvas, one object, one crisp line | `editorial-paper` / `dark-neon` |
| `modern` | Fast charcoal opener, bold type, high-energy default | `dark-neon` / `bold-creator` |
| `glass` | Frosted glass cards, rounded UI overlays, clean modern look | `dark-neon` |
| `futuristic` | Sci-fi cyan line-work, corner brackets, mono readouts | `dark-neon` |
| `comic` | Print comic: primary colors, halftone dots, thick ink borders | `bold-creator` |
| `fashion` | Footage carries everything, one short crisp white word at a time | `editorial-paper` |
| `lifestyle` | Warm natural tones, relaxed creator storytelling | `editorial-paper` |
| `lines-of-light` | Dark cinematic glow streaks and light leaks | `dark-neon` |
| `historical` | Documentary storytelling with warm vintage texture | `editorial-paper` |
| `horror` | High-tension dark thriller cuts and dramatic grade | `dark-neon` |
| `grunge` | Raw textured paper grain, torn-edge accents, contrarian hot takes | `bold-creator` |
| `psychedelic` | UV blacklight poster look, neon cyan rimmed type, magenta glow | `dark-neon` / `bold-creator` |

The themes the service really has are those `contentskills_list_themes` returns; the Video styles tab lists exactly those, each with a **See it in the library** link to its page (`/library/<theme>`).

---

## 3. Path A — The Video Engine

### Step A1: Sync THIS Brand's Identity & Active Video Style Safely
Before writing any video storyboard:
1. Read the brand brief (`contentskills_get_brand_brief`), `style/active.json`, and `style/videos/<active-video>/style.json` (if present).
2. **`me.name`**, **`me.handle`** and **`me.keyword`** of the user's settings are filled only where they are empty. A value the user already set stays (as do the `audio`, `captions`, and `voice` keys); ask before replacing one.
3. `colors`, `fonts`, `captions`, and `pace` of the active video style are merged into the user's style profile (**preserving** existing learnt `prefs[]`!).

*Clicking **Set as default** in the Brand Studio's **Video styles** tab performs this safe merge automatically*, and is the normal way: ask the user to click it, or, when they chose the style in chat, call `contentskills_set_default_style {kind: "video", id: "<slug>"}`, which does the same. `settings/user.json` and `style/profile.json` are not files here; never write them into the workspace.

If you set the default yourself by writing `style/active.json`, the Studio marks the style as default but the editor's profile has not changed. Call `contentskills_set_default_style` instead; only if that is not possible, do the merge by hand: `contentskills_get_settings` (returns `settings` and `style`), then `contentskills_save_style {style}` with the whole profile (the existing one, with `theme` = the style's base theme, and its `colors`, `fonts`, `captions`, `pace` replaced; `prefs` kept as they are), and `contentskills_update_settings {own}` only to fill an empty `me.name`, `me.handle` or `me.keyword` (send every setting they should keep). A storyboard uses the profile with `"style": "profile"`.

Not available in the hosted service: the backup copy `style/profile.before-brand-os.json`. Before replacing a profile that Brand OS did not write, show the user what it holds and ask.

### Step A2: Visual Video Editor & Effects Gallery
- Users can jump from the **Video styles** tab into the theme's page of the Library (**See it in the library** / **See its pieces and effects**), and open any video they are making from **My videos** in the web app.
- When they pick or save a style, record it in `style/active.json` (`"video": "<slug>"`) and save any custom rules in `style/videos/<slug>/` (`style.json` + `instructions.md`). The tab's **Change the style** button sends `Customize my <slug> video style instructions: …`.

### Step A3: Pick the Exact Video Workflow (the `make-video` skill)
Read `contentskills_get_skill {id: "make-video"}` and run the matching path:

1. **Talking-Head Clip Edit (attached in chat or in `raw-videos/<clip>.mp4`):** (the Studio's **Edit a clip in this style** button sends `Edit my raw clip using my <slug> video style`)
   - If the user attached a video file in chat, quietly upload it into `raw-videos/` first (`contentskills_create_brand_upload`) so the workspace stays organized without asking them to move files.
   - Create the project and put the clip in it: `contentskills_create_upload_url {name, path: "raw/take.mp4", contentType: "video/mp4"}`, PUT the bytes (a clip already in `raw-videos/` is fetched from its link in `contentskills_list_brand_files {prefix: "raw-videos"}`), `contentskills_complete_upload`.
   - Use ContentSkills' **Footage edit** workflow (`contentskills_start_job` kind `"cut"` with `raw`, then kind `"footage"`, each followed with `contentskills_get_job`; then the plan and the storyboard with `contentskills_save_storyboard`): cut dead air, transcribe, apply the active video style + the synced style profile's captions/colors, add relevant motion graphics/3D/charts/SFX.
2. **Script-to-Video / Faceless Short (`Make Tuesday's video`):**
   - Pull the spoken script from `weeks/YYYY-MM-DD/<day-folder>/post.md` (`contentskills_read_brand_file`).
   - Use ContentSkills' **Shot storyboard** workflow (`"shots": [...]`) with the free voiceover (`contentskills_start_job` kind `"voice"`) + active video theme + synced brand colors.
3. **Reference Reel Cloning (a reel attached in chat or in `references/<ref>.mp4`):** (the Studio's **Add a style from a reference reel** button sends `Clone the video style from my reference reel and save it as a video style`)
   - Upload the reel into a project as `assets/reel.mp4` (`contentskills_create_upload_url`, PUT, `contentskills_complete_upload`) and run `contentskills_start_job {name, kind: "style", reel: "assets/reel.mp4"}`, then `contentskills_get_job` until it finishes. Read the `style.json` and the sheet among its outputs, fill in fonts and captions by looking at the sheet, save the `style.json` + plain-English `instructions.md` into `style/videos/<slug>/` with `contentskills_write_brand_file`, and set `"video": "<slug>"` in `style/active.json` so it appears inside the **Video styles** tab. Then Step A1 (ask the user to click **Set as default**).
   - From a reel's web address: `contentskills_start_job {name, kind: "style", url: "<public link>"}` in place of the upload and `reel`; the service downloads it. Not available in the hosted service: a link that needs a login (Instagram often does; no browser login is used). When the job fails on the link, ask the user for the file.

### Step A4: Visual Storyboard Gate → The User Approves in the Web App → Save Into the Post Folder
- The save tools (`contentskills_create_project`, `contentskills_save_storyboard`) return the project page link as `reviewUrl`. Stop at the storyboard, AND give the user this crisp plain-English choice:
  > **Your storyboard is ready:** `<reviewUrl>`
  > 1. Want to tweak a scene? Leave a note on that scene (or tell me in chat).
  > 2. Like it? Click **Approve and make the video** on that page, then come back and say **"Save my finished video to `<Day>`'s post."**
- **Chat approval does not exist here.** Not available in the hosted service: approving for the user. Only the user approves, on the project page; "Approved — render and save it" typed in chat approves nothing. Send the link again and wait.
- Notes the user left are read with `contentskills_list_notes {name}` and answered with `contentskills_update_note` when they come back.
- **On "Save my finished video":** look with `contentskills_list_files {name, prefix: "out/"}`. If `out/cut.mp4` already exists, do **not** re-render. If the storyboard is approved (`contentskills_get_project`) and no video exists, start `contentskills_start_job {name, kind: "make"}` and follow `contentskills_get_job` (and the `quality-check` skill) until it passes.
- Copy the video into `weeks/YYYY-MM-DD/<day-folder>/video.mp4`: `contentskills_copy_to_brand {project: "<name>", file: "out/cut.mp4", to: "weeks/YYYY-MM-DD/<day-folder>/video.mp4"}`. The service copies it; nothing is downloaded.
- Update that day's `post.md` (`**Status:** Video Ready ✓`) and `weeks/YYYY-MM-DD/calendar.md`.
- Give the user the Studio so they can play the video right inside their Weekly Board: `contentskills_get_brand_studio`.
- Prompt the user: *"Your edited video is live on your Weekly Board (`<the Studio link>`). Ready to schedule it with Blotato? Say **Schedule it**."*

---

## 4. Path B — ContentSkills Not Set Up Yet

Does not apply to the hosted service: the video engine is always there, with no download and no setup. Never offer `npm run setup` or a repository to clone.
