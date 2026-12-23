---
name: make-video
description: Use when making or editing short vertical videos with the hosted ContentSkills service — writing or changing a storyboard, editing a talking-head clip (cut, transcribe, layouts, zooms, captions, effects, transitions, sounds), choosing or building theme pieces, re-making one section, or acting on the user's review notes.
---

# Making videos: the working playbook

The skill `reference` is the reference (every storyboard field): `contentskills_get_skill` `{"id": "reference"}`. The
skill `video-rules` holds the standing rules: `contentskills_get_skill` `{"id": "video-rules"}`. Both were written for
the local command line: where they name a command or a file, section 10 here gives the tool.
The person you are working for is described by `contentskills_get_settings`: `settings` (name, handle, loudness, caption
line) and `style` (their look and learnt tastes). Read both before writing a storyboard. When the user states a
preference that would last beyond this video, ask in one line whether to keep it for every video, and only on a yes write
it there (`contentskills_update_settings`, `contentskills_save_style` with a new entry in `prefs`), never into a
storyboard or a piece (`video-rules`, "The user's settings").
This file is how to get a good video out quickly and change it without wasting the user's time.

Nothing runs on the user's machine. You call tools on the service; the user reviews and approves in the web app;
workers render. Long work is a job: `contentskills_start_job` returns a `jobId`, then `contentskills_get_job` about
every 20 seconds until `status` is `succeeded` or `failed`. One job per project at a time (only `patch` jobs wait in
line, section 7). Every tool result that leaves
you with a next step says it in `next`: read it.

Carry a job on your own up to an approved-ready storyboard, without asking questions between stages. Then **stop**:
send the user the project page (the `reviewUrl` that `contentskills_create_project`, `contentskills_save_storyboard`
and `contentskills_get_project` return) with a short beat-by-beat summary, and end your turn. There the user plays it,
leaves a note per scene and presses "Enviar notas a Claude", or presses "Approve and make the video" (which approves and
makes it for you). If you work through the studio command, run `listen <project>` in the background before ending your
turn: the notes they send arrive by themselves (section 7). Otherwise
`contentskills_list_notes` `{"name"}` lists them with `"stage": "storyboard"`; apply each that is not done, close it
with `contentskills_update_note` `{"name", "id", "status": "done", "reply"}`, tell the user, stop. If they approve in
chat instead: there is no tool for it. Only the user approves, on the project page; ask them to press the button there,
then check `approval` with `contentskills_get_project` and start `contentskills_start_job` `{"name", "kind": "make"}`.
`make` is refused without a current approval; any storyboard change before the first video needs a new one.
Also stop for things that cost money or publish something, or when the brief is truly ambiguous.

**Storyboard rounds must be fast (the user's rule).** At the storyboard stage do not render the video: no
`"kind": "preview"` section, no `"kind": "qa"` with `"preview": true`,
no frame sheets for every beat. Edit the storyboard, save it (the save runs the check and returns `problems`), run
`"kind": "frames"` with `"mode": "scenes"` (one frame per scene with its graphics, no quality check, seconds: the grid of
frames at the top of the project page), `"kind": "sketch"` if needed, send the link. One still only for a face-placement question. Python picture effects
(cut-outs, poster, fly-through, 3D behind the speaker, grades) are rendered by `make`, after approval.

## 1. Pick the workflow

| You are given | Workflow | Storyboard has |
| --- | --- | --- |
| A topic or a script, no footage | **Shot storyboard**: one shot per spoken line, narrated by the service | `"shots": [...]` |
| A recorded clip (a talking head) | **Footage edit**: the clip runs throughout, graphics on top | `"footage": {...}` |

A project is made with `contentskills_create_project` `{"name"}` (lowercase letters, digits, dashes), with or without
its first storyboard and plan. Everything it needs lives in it. A file on the user's machine (a raw take, pictures, a
recording) goes in with `contentskills_create_upload_url` `{"name", "path", "contentType"}` (`assets/<file>` for
pictures and clips, `raw/<file>` for a raw take, `voice/<file>` for a recorded voiceover), an HTTP PUT of the bytes to
`upload.url` with `upload.headers`, then `contentskills_complete_upload` `{"name", "fileId"}`. The project must exist
first. A storyboard names an uploaded file as `projects/<name>/<path>`.

### When the user gives a reference

A reference (a video, an image, a link, "make it like X") sets the **look** as well as the pacing. Analyze it visually
before choosing a theme or writing a storyboard. Reading its script or notes is not enough.

- **A video:** go through it frame by frame. Make contact sheets that cover the whole video, at least 2 frames a
  second, plus every shot change. Not available in the hosted service: a job that draws contact sheets of a reference
  at a rate you choose. If you have a shell and the file, make them yourself:
  `ffmpeg -i ref.mp4 -vf "fps=2,scale=270:-1,tile=6x4" ref-sheet-%02d.jpg`, and add
  `select='gt(scene,0.3)'` to catch the cuts. Otherwise upload it to `assets/` and run `contentskills_start_job`
  `{"name", "kind": "style", "reel": "assets/<file>"}` (or, for a public link, `"url": "<link>"` in place of
  `"reel"`: the service downloads it, without any login): it writes `style-reference/` in the project with a contact
  sheet (`sheet.jpg`), frames and what it measured (`contentskills_list_files` `{"name", "prefix": "style-reference/"}`
  gives the links). Open every sheet. Step through fast beats one frame at a time.
- **An image:** open it at full size.
- **Write down what you see**, beat by beat. Not available in the hosted service: a `reference.md` kept in the
  project (a project holds media and JSON only). Keep the notes in your working notes for the conversation and give
  the user the short version with the storyboard:
  - backgrounds and colours;
  - type (font, weight, case, size, placement);
  - the caption style and how keywords are highlighted;
  - layouts (full frame, cards, split, takeovers);
  - each graphic and what it shows;
  - transitions and effects, and where they land;
  - the cut rate.
- **Measure its pace**: upload the reference to `assets/`, then `contentskills_start_job`
  `{"name", "kind": "pace", "file": "assets/<file>"}` and read the numbers in the job's `log` (words per second, first
  word, visual hits per second, the longest still stretch). Write them into your notes. A contact sheet shows the look,
  not the pace: step through the first 6 s at 6 frames a second (`fps=6,tile=12x3` with ffmpeg, if you have a shell)
  and note what lands on which word.
- **Pick the theme that matches.** Then say in one line which theme or UI kit matches and what differs. If none
  matches, adapt or build one (`contentskills_create_theme`); do not fall back on the default (`editorial`).
- **Compare before reporting.** Put the reference's sheet beside your own (`"kind": "frames"`, `"mode": "moments"`,
  `"seconds": [...]` draws a sheet of those moments) at the same beats and fix what does not match. Then make a section
  of ours (`"kind": "preview"`, `"section"`) and run `"kind": "pace"` with `"file": "out/sections/<id>.mp4"` on it: our
  visual hits per second and longest still stretch must be within about 20% of the reference's before the storyboard
  goes to the user.

## 2. Themes

- One **base theme** per video (`"theme": "comic"`); every graphic, caption, effect and transition comes from it. The
  table of looks is in the skill `reference`; `contentskills_list_themes` lists every theme with a summary of its look,
  `contentskills_get_theme` `{"slug"}` gives its palette, rules and categories, and `contentskills_list_library_items`
  `{"slug", "category", "search"}` the pieces with the name a storyboard uses and the props each takes. For the user,
  the Library page of the web app (`/library`) shows the themes and their pieces.
- A **second theme only as an accent**, only when the user asks, on a handful of beats: an overlay, effect, transition
  or caption-track entry carries `"theme": "comic"`. Two styles must never compete in one frame.
- Build a new piece only when nothing in the library fits. It draws with the theme's kit and follows the piece contract
  (`seek(t)` depends only on `t`). Not available in the hosted service: adding a piece to a built-in theme or writing
  its `catalog.json` entry. Make the user's own theme on top of the built-in one (`contentskills_create_theme`
  `{"slug", "extends", "title"}`), write the piece into it with `contentskills_save_piece` `{"slug", "category",
  "itemId", "name", "description", "code"}` (the description is what the catalog entry was), set the storyboard's
  `"theme"` to the new id, and look at it before using it (a `stills` or `frames` job). Read the skill
  `building-a-theme` first.
- **The Claude app look** (`ui/claude`, a UI kit, not a theme) works in any video, over any base theme: an
  overlay with `"theme": "ui/claude"`. Use it whenever a video shows Claude doing the work. Pieces (`overlays/…`):
  `composer` (clip attached, slash command typed on the keyboard with autocomplete; `menu` + `hold` show the
  slash-command list), `chat` (command pill, "Editing with…" spark; put the clip in a card layout x 30, y 545,
  632 x 1125 for the result; or `reply` for a streamed answer), `stamp` ("Edited by Claude" pill on a result),
  `greeting` (new chat, a keyword typed and sent), `endcard` (comment-keyword end card with a grid of results).
  Full-screen pieces paint the whole app, so use them as cutaway moments, not over the face. Not available in the
  hosted service: restyling the app by editing the kit's `ui.js` (colours, top bar, keyboard, icons); the kit is built
  in, so change only what each piece's props take (`contentskills_list_library_items` `{"slug": "ui/claude",
  "category": "overlays"}`).

## 3. The storyboard standard

1. **Lots of visuals by default.** Unless the user asks for a minimal or text-led video, most beats show a picture that
   explains the line (chart, 3D scene, lottie, drawing, UI), never only the sentence in big type. If the theme has nothing
   that draws the subject (an animal, a place, an object), build a piece in the user's own theme (section 2). The check
   fails a shot storyboard with fewer than half picture shots, and a plan with fewer than a third picture beats;
   `"visuals": "minimal"` (only on the user's word) waives it. A video that already exists keeps the counts it was made
   under.
2. **Start from the ideas, not the library.** Write the visual plan first (`video-rules`, "The visual plan"): for each
   beat, its kind (big text, just talking, or a picture that explains), then the theme piece that draws it, or a new
   piece built in the theme. Keep it varied; the key ideas get explanatory visuals; plan the story sounds (risers into reveals, hits on the big
   line, silence before a punchline). The plan is the `plan` input of `contentskills_create_project` and
   `contentskills_save_storyboard`; the check enforces it on new projects.
3. **Audition 2–4 candidates and pick by looking.** Put the real content in, draw stills side by side (`"kind":
   "stills"`), keep the one that reads fastest on a phone. Record what was tried and why the winner won. Not available
   in the hosted service: an `auditions.md` file in the project. Leave the tried candidates in the shot's `candidates`
   with their `status`, and say what was tried and why the winner won in the summary you send the user.
4. **Every beat has a job** — hook, proof, demo, contrast, turn, payoff, ask. If a visual does not make the spoken
   point land faster than the words alone, cut it.
5. **Contrast between neighbours**: consecutive beats differ in layout, scale, colour or direction of motion.
   Strongest visual on the strongest line.
6. **Pace**: something changes every half second to a second, on stressed words; nothing sits still for more than
   about a second. In a shot video (no footage) this means **one shot per phrase, not per sentence** (about 1-1.5 s),
   hard cuts inside a sentence (no transition) and a short punch between sentences, **timed beats inside every shot**
   (a stamp, strike, chip, tick or counter on the key word, from the word times), and `"lead": 0` in the storyboard
   so each shot opens on its first word instead of 0.1 s of silence (cut the take mid-pause, a hair after each last
   word). One scene per sentence at 2.4 s a shot reads as much slower than a fast-cut reference.
7. **True data.** Numbers come from the script or from the project itself (`"use": "project"` pieces read the edit
   decision list and the storyboard). Never invent figures — unless the user asks for made-up ones in their own video;
   then do it only where asked and record it in the project: `contentskills_add_note` with the user's own words on the
   stretch it covers, closed with `contentskills_update_note` and a reply that says which figures are made up.

Name the beats as **sections** (below) so they can be previewed and reviewed one at a time. A long storyboard is
easier to keep right when a small script writes it. Not available in the hosted service: a `build-storyboard.py` or
`.mjs` kept in the project and re-run by the pipeline. If you write the JSON with a script, it is yours to keep on
your side: start every run from the storyboard `contentskills_get_project` returns (the user's trims and the service's
own changes are in it) and save the result with `contentskills_save_storyboard`.

## 4. Shot storyboard, start to finish

Each line below is `contentskills_start_job` with that `kind`, followed by `contentskills_get_job` until it finishes,
unless it names another tool. A finished job lists what it made in `outputs`, each with a link to open.

```
contentskills_create_project / contentskills_save_storyboard   # the check: every piece, effect, transition exists; returns "problems", or "runningOrder" with the sections
kind "voice"                                    # narration in the user's usual voice (the built-in one is free) with real word timings (only changed lines are redone)
kind "voice", "recording": "voice/<file>"       # narration from a recording (upload it to voice/ first): cuts and stitches the recording of the script to create the voice track for the script
kind "stills"                                   # out/review/<nn>-<shot>.jpg: every candidate side by side — open them and judge
storyboard: candidate "status": "usable" | "rejected", shot "pick": <index>, then contentskills_save_storyboard   # what `npm run mark` did
kind "sketch"                                   # out/sketch/storyboard.jpg, one still image of the whole storyboard: look at every shot for words cut off by the frame edge and captions on the drawing, and fix before sending
# then send the user the "reviewUrl" and stop until they approve (or press the button)
# approval: no tool. Only the user approves, on the project page.
kind "make"                                     # check + voice + combine -> out/cut.mp4 (full 1080x1920; "scale": 0.5 is a draft, and QA fails a half-size cut)
```

2–3 candidates per shot. If none works, write a better one and go round again for that shot.

## 5. Footage edit, start to finish

1. **Cut** a raw take: upload it to `raw/<file>` (section 1), then `contentskills_start_job` `{"name", "kind": "cut",
   "raw": "raw/<file>", "list": true}` and read the numbered transcript in the job's `log`; then the same without
   `"list"` (with `"drop"` / `"keep"` word numbers such as `"12-15,40"` for your own decisions: read the listed
   transcript for false starts and restarted sentences the detector missed). It writes `edit/clean.mp4`,
   `edit/words.json`, `edit/edl.json`. Never skip it: a `footage` job is refused without a cut take and the check and
   `make` fail without `edit/edl.json` (only `"uncut": true` with `"video"`, for an already edited or few-second clip,
   skips it).
   The user wants it tight: every pause over 0.15 s goes (`"gap"`, the default), but never the tail of a sentence
   (`"padEnd"`, 0.22 s). Whisper hides false starts and pauses inside stretched words, so the cut re-transcribes every
   word over 0.7 s, cuts silences measured in the sound, and prints "Check by ear" in the `log` for anything still
   suspicious. Read that line before building the storyboard.
   **Never judge a cut by its transcript alone**: a transcript folds a repeated word into one, gives no word to a
   cough or a click, and stretches a word over the breath after it. So both logs also report the sound itself:
   - the `"list"` log ends with the **sounds no word accounts for** in what would be kept (a short burst, or a gap
     between words that is not quiet: a breath or a cough, unless words are there that the transcript missed) and
     **words said twice in a row**, each take with its loudness. Take a stray sound out with
     `"sounds": "12.3-12.9,40.1-40.6"` (seconds in the recording, as printed); of two takes keep the later, louder
     one with `"drop"`.
   - the cut's log ends with **"Scan of the cut"**: clean, or what is still in the clip (stray sounds, pauses left
     in, repeats), each with its time in the recording. Fix what is a mistake and cut again; **repeat until the scan
     is clean** or lists only what you mean to keep.
   - after every dropped take the log prints **how the sentence now reads across the join**. Read each one: a cut
     that takes the sense with it is worse than the repeat (`"keep"` puts words back).
   A sentence ending is never clipped: the cut waits until the sound has been at room tone for 0.08 s, at least
   0.12 s after the last word, on top of `"padEnd"`.
   **Report honestly.** The scan measures; it does not listen. Tell the user what you did not hear or check (the
   joins, anything the scan still lists, any "Check by ear" word) instead of calling the cut clean.
   Audio: the cut levels every phrase to the same loudness (they move nearer and further from the mic), then
   normalises to the house voice level (`audio.voiceLufs` in the user's settings, -14 LUFS by default). For an existing cut, redo only the
   audio with `{"kind": "cut", "relevel": true}` (optional `"lufs"`), then `"kind": "footage"` and `"kind": "make"`.
   Trims after the cut: on the project page, "Review the video", the user pauses on the moment in a scene, presses
   "Cut start → here" or "Cut here → end", then "Make the cut"; or you start `{"kind": "trim", "cuts": [{"start": a,
   "end": b}, …]}` (seconds on the current video). It cuts `edit/clean.mp4` and the finished video, moves words, edl
   and the storyboard, records `edit/trims.json`, and keeps every graphic on its word. The service saves the moved
   storyboard as a new revision: read the project again with `contentskills_get_project` before any further edit, or
   your next save undoes the user's trims. To re-make everything after a trim as well, start `"kind": "make"`.
2. **Prepare**: `contentskills_start_job` `{"name", "kind": "footage"}`. It takes the cut take and its words (for an
   uncut clip it transcribes), uses the project's theme when the storyboard already names one, and writes `faces.json`,
   `words.json` and, when the project has no storyboard yet, a starter storyboard as a new revision: read it with
   `contentskills_get_project`.
3. **Read the words** with `contentskills_get_words` `{"name"}` and place everything on the words: a counter when a
   number is said, list items as they are named, a chart when a quantity or comparison is spoken.
4. **Face clearance.** `faces.json` `bounds` is the area to keep clear (`contentskills_list_files` `{"name", "prefix":
   "faces.json"}` gives the link to read it). Nothing may sit on the face. Put panels above or below it; use
   face-following pieces (`props.locate`) when a graphic should track the head.
5. **Layouts** move the clip itself (card, half frame, small window over a chart, split). Use them for contrast between
   beats; a hard switch (`"ramp": 0`) on a jump cut, a short move elsewhere.
6. **Zooms** on stressed words and turns in the argument; vary the sizes; `rampIn`/`rampOut: 0` for a punch on a cut.
7. **Captions** run throughout. `captionTrack` switches style for a stretch (dark type on a light backdrop), moves the
   captions (`dy`) or hides them under a busy card. `emphasis` marks the words that matter; level 2 puts a word alone.
8. **Effects** change the footage only, so type stays sharp. Add `"layer": "all"` only when the whole picture,
   captions included, should be hit (a strobe, a grade the script calls for).
   **Edit effects** are full-frame looks with the person kept in front (`giant_city`, `claw_machine`, `poll_glass`,
   `myth_marker` and the rest: `contentskills_list_library_items` `{"slug": "shared", "category": "edit-fx"}`, the
   names in `docs/REFERENCE.md`, "Edit effects"). Users ask for one by name or in plain words ("put the poll look at
   4 seconds"). Find it in that list, then add it as one entry spanning the moment, every word on screen in
   `"props"`: `{"name": "poll_glass", "at": 4, "seconds": 3.4, "where": "all", "amount": 1, "props": {...}}`.
9. **Transitions** sit exactly on a cut in the picture (`at` = the cut). Put a punch-in change or an effect on every
   jump cut in `edit/edl.json` (its link: `contentskills_list_files` `{"name", "prefix": "edit/"}`) so the cuts read as
   intended.
10. **Sounds are automatic**: each cut, transition, layout move and graphic brings its own sound, thinned so they never
    crowd (`video-rules`, "Sound effects follow the picture"). Do not write a `sounds` list by hand; override one moment with
    `"sound": "<sfx id>"` / `null` on that entry (`contentskills_list_library_items` `{"slug": "shared", "category":
    "sfx"}`, `gain` −10 to −20 dB, `siren` about −24).
    The voice is never altered; check `out/sound-report.json` after a make.
11. **Approval.** Save the storyboard and fix every problem it returns, check the layout with `"kind": "sketch"` (no
    rendering at this stage), then send the user the `reviewUrl` and a beat-by-beat summary, and stop. After they
    approve on the project page: `contentskills_start_job` `{"name", "kind": "make"}` (their "Approve and make the
    video" button starts it for you). Fixing a FAIL in the final quality check needs no new approval.
    Approval is needed once: after the first video, the user's notes are applied and the video re-made directly.

## 6. Sections, the cache and quick looks

- **Sections** name the parts of a video. Footage: `"sections": [{"id": "hook", "title": "…", "start": 0, "end": 1.7, "job": "hook"}, …]`
  in seconds, covering the clip with no gaps or overlaps. Shots: `{"id", "title", "shots": ["hook", "pipeline"], "job"}`,
  every shot once, in order. Without them sections are derived (cuts in the picture, or one per shot).
  Saving the storyboard lists and validates them (`runningOrder`, `problems`).
- **A re-make only redoes what changed.** Drawn frames, half-second chunks of the composited picture and the later
  passes are kept by the service for the project, keyed by everything they are made from (storyboard entries on screen,
  piece and theme code, words, size). Change one prop and only that stretch is drawn and composited; the transitions and
  sound passes then run over the whole video (seconds). Nothing changed: it says so and does nothing. The service keeps
  the cache of recently worked projects only; a project that has been left a long time is drawn in full once.
- **Effects are keyed one by one.** A chunk holds the fingerprint of only the effects on it, so a change to one effect
  re-composites only that effect's chunks. Built-in effects and the pipeline's code cannot be edited from here; a piece
  you change in the user's own theme invalidates only the frames it is on.
- **The quality check reuses the transcript when the sound is identical** (`out/heard-audio.txt`), so a picture-only
  note re-checks faster. Locally it also re-measures only changed frames (`out/.layout-frames.json`); that file is the
  pipeline's scratch and is not kept between jobs here, so do not count on it.
- `"noCache": true` on a `make` redoes everything. Use it when a result looks stale, or for one clean full draw of a deliverable
  (a frame drawn out of order can differ from the same frame drawn in order by a few pixels at 1–3 levels of 255: invisible, not bit-identical).
  Not available in the hosted service: deleting the cache yourself; `"noCache": true` is the way.
- **Section preview**: `contentskills_start_job` `{"name", "kind": "preview", "section": "<id>"}` (or `"section":
  "18.2-20.4"`, a range of up to 20 seconds) writes `out/sections/<id>.mp4` with sound, half a second either side,
  without touching `out/cut.mp4`. It needs no approval. What it makes is reused by the next full make. Not available in
  the hosted service: a full-size section preview (`--scale 1`); a preview is a quick look at draft size.
- **Stills** are faster still: `{"kind": "frames", "mode": "moments", "seconds": [18.4, 19.2, 20.1]}` draws them on one
  sheet (up to 12 moments; talking-head projects only).

## 7. The review loop

The user watches on the project page, under "Review the video" (the same `reviewUrl`), selects a section or a range and
leaves a note: the text and, in the Details tab, a kind (change / cut / keep / question). "Corregir ahora" sends one note to you,
"Agregar a pendientes" saves it for later and "Enviar notas a Claude" sends every pending one on that tab. After sending the link, run
`listen <project>` with the studio command, in the background, and end your turn: sent notes arrive in your chat by
themselves. Apply them and listen again (in Codex, run it once: it keeps listening). One listener per video. A sent note
has status `in-progress`, one only saved is `open`. You read and answer them with tools.

```
contentskills_list_projects, then contentskills_list_notes per project   # which projects have open notes (there is no one call for all projects)
contentskills_list_notes {"name", "status": "open"}                      # each open note: id, stage, section, range, kind, note
contentskills_update_note {"name", "id": "m3", "status": "in-progress"}  # say you are on it
contentskills_start_job {"name", "kind": "preview", "section": "<id>"}   # a quick look at just that part while you work
contentskills_start_job {"name", "kind": "make"}                         # re-make right away at full size: no storyboard page, no new approval at this stage
contentskills_update_note {"name", "id": "m3", "status": "done", "reply": "what you changed"}   # closes the note; the page shows the reply
contentskills_update_note {"name", "id": "m3", "reply": "a question back"}                      # answer without closing
```

On a finished talking-head video, `{"kind": "patch", "section": "<id>", "label": "what changed", "marks": ["m3"]}`
re-makes only that section and splices it in, when you changed only that section's storyboard entries
(`video-rules`, "Changing a video that exists"); `contentskills_get_history` lists what can be taken back with
`{"kind": "undo", "change": "<id>" | "last"}`. Several `patch` jobs for one video may be started at once (one per
section): they wait in line and run one after another. A change the user asks for in chat is written down with
`contentskills_add_note` in their own words, so it is tracked with the others.

To see what is on screen at a note, look at the storyboard entries inside its range, or draw it (`"kind": "frames"`,
`"mode": "moments"`). Screenshots the user attached are in `shots`: `contentskills_list_files` `{"name", "prefix":
"review-shots/"}` gives the links.

Rules: change **only** what the notes ask for, in the sections they point at; `keep` notes mean leave it alone;
answer `question` notes with a `reply` instead of editing; look at the result before `"status": "done"`; say in the reply
exactly what changed. When the user writes a reference such as `my-video · reels (18.2–20.4 s)`,
that is the project, the section id and the range.

## 8. Looking at results

You cannot watch video or hear sound. Look at stills, and say so: ask the user to watch for motion, timing and audio.

- Shots: `"kind": "stills"`. Footage: `"kind": "frames"` with `"mode": "moments"` and `"seconds": [...]` (one sheet),
  or `"mode": "run"` with `"from": 3, "to": 6, "fps": 6` for a run (at most 20 seconds). Frames show everything except
  transitions and sound. Open the pictures from the links in the job's `outputs`; the links expire after an hour, so
  fetch the job again (or `contentskills_list_files`) for fresh ones.
- For transitions or the finished file: not available in the hosted service: a still pulled from the finished video at
  a time you choose. Open `out/qa.png`, the contact sheet the quality check makes from the finished video; or, if you
  have a shell, download `out/cut.mp4` from its link and run
  `ffmpeg -ss <t> -i cut.mp4 -frames:v 1 still.jpg` yourself.
- Check, every time: nothing on the face; nothing cut off or above y ≈ 190; every label readable at phone size;
  the frame at the middle **and** the end of each graphic's slot (is the text fully in?); captions not fighting a card;
  the first frame is already interesting; neighbours look different.
- Read `out/sound-report.json` (`contentskills_list_files` `{"name", "prefix": "out/"}`): true peak at or under −1.5 dBTP
  and the mix within half a LU of the voice, or a `note` saying why not.

## 9. Pitfalls already paid for

- **Graphics over the face.** Check `faces.json` bounds after zooms and layouts, on frames, not in your head.
- **Top-of-frame safe area.** Keep graphics at about y ≥ 190 (frame pixels, 1080×1920), and off the hair when the head is high in frame.
- **Text caught mid-entrance.** A slot shorter than the piece's entrance shows half-arrived text. Give each element
  about 1.2 s, or use a faster piece, or start it part-way in with `"offset"`.
- **Invented numbers.** A chart with made-up figures is a defect unless the user asked for it and it is recorded.
- **Captions on busy cards.** Hide or move captions (`captionTrack` `hide` / `dy`) while a full card is up.
- **`visibility: visible` inside a piece** shows through an overlay that is hidden; pieces must not set it explicitly.
- **A second job on a busy project** is refused: one job per project at a time. Only `patch` jobs wait in line behind
  what is running. Wait on the job id with `contentskills_get_job`; do not start the same job again.
- **Saving over a newer storyboard.** The user edits in the web app and jobs (`footage`, `trim`, `template`) can write
  the storyboard too. Read with `contentskills_get_project` just before editing and pass its `revision` as
  `expectedRevision` when saving.
- **Editing generated JSON.** If you wrote the storyboard with a generator script of your own, change the script.
- **Old versions.** `out/cut-v<n>.mp4` are the user's earlier iterations, kept by the service beside the current video
  (`contentskills_get_history` lists them): never replace or remove them. Not available in the hosted service: copying
  the current cut to the next `cut-v<n>.mp4` yourself before a big change. Ask the user to download it from the project
  page first, or make the big change on a copy: `contentskills_duplicate_project` `{"name", "newName"}` ("Make a
  copy" in the project page's ⋯ menu) copies the storyboard, plan and uploads, not the videos, notes or approval.

## 10. Commands

What each local command is here. A `kind` is `contentskills_start_job` `{"name", "kind", …}` followed by
`contentskills_get_job` `{"jobId"}`.

| Local command | Here |
| --- | --- |
| `npm run dashboard` | Not available: there is no local server. The user works in the web app: My videos, a project page (`/projects/<name>`: Storyboard, Review the video, Details), Library, Gallery |
| `npm run link [<name> [review]]` | The `reviewUrl` in the result of `contentskills_get_project`, `contentskills_create_project` and `contentskills_save_storyboard`: the project page, for both the storyboard and the review |
| `npm run check <name>` | Every `contentskills_create_project` and `contentskills_save_storyboard` checks the storyboard and returns `problems`, or `runningOrder` with the sections; `contentskills_get_project` returns the same for the saved one |
| `npm run voice <name>` | kind `voice`: narrate a shot storyboard in the user's usual voice (the built-in voice is free; ElevenLabs is not set up in Video Studio) |
| `npm run voice <name> -- --from <recording> [--list \| --shot … --accept …]` | kind `voice` with `"recording": "voice/<file>"` (uploaded first), and `"list": true`, `"shots": [...]`, `"accept": [...]`: narrate it with the user's own recording: finds each line in it and makes the one voice track the shots follow |
| `npm run stills <name>` / `npm run mark …` | kind `stills`; then set the candidate's `"status"` and the shot's `"pick"` in the storyboard and save it |
| `npm run cut <name> <raw video> [-- --list \| --drop … --keep … --sounds …]` | kind `cut` with `"raw": "raw/<file>"`, and `"list": true`, `"drop"`, `"keep"`, `"sounds"` (also `"gap"`, `"padEnd"`, `"padIn"`, `"padOut"`, `"tight"`, `"lufs"`, `"relevel"`): tighten a raw take; writes `edit/` |
| `npm run transcribe <video> <words.json>` | kind `transcribe` with `"file"` (for example `"raw/take.mp4"` or `"footage.mp4"`): word timings only, in the `log` and an output file; `"replaceWords": true` makes them the project's words. Read and correct the project's words with `contentskills_get_words` / `contentskills_save_words` |
| `npm run footage <name> <video> [words.json] [--theme <theme>]` | kind `footage` (after a `cut`; or `"uncut": true` with `"video"`): start a footage project |
| `npm run frames <name> <seconds…> [-- --sheet --from --to --fps --scale]` | kind `frames` with `"mode"`: `"moments"` + `"seconds"`, `"run"` + `"from"`, `"to"`, `"fps"`, `"scenes"` (the storyboard's frames: one per section, no quality check) or `"strip"` (the whole video at a glance): stills of the finished picture |
| `npm run approve <name> [-- --status \| --revoke]` | Not available, by design: only the user approves, on the project page. Status: `approval` from `contentskills_get_project`. Revoking: the user's "Withdraw approval" on that page |
| `npm run make <name> [-- --scale 1] [--section <id\|a-b>] [--no-cache] [--jobs 4]` | kind `make` (needs approval; full size by default, `"scale": 0.5` for a draft, `"noCache": true`, `"qaWarn": true` only when the user accepts the findings); one section is kind `preview` with `"section"` (needs no approval). `--jobs` is not available: the service decides |
| `npm run review [<name>] [-- --done <id> "<reply>" \| --progress <id> \| --reply <id> "…" \| --reopen <id> \| --add <section\|a-b> "<note>" \| --all \| --json]` | `contentskills_list_notes` `{"name", "status"}` (leave `status` out for all of them), `contentskills_update_note` `{"name", "id", "status": "done" \| "in-progress" \| "open", "reply"}`, `contentskills_add_note` `{"name", "note", "start", "end", "kind", "section"}` |
| `npm run sfx` / `npm run setup` | Not available: the sound effects and the tools are the service's own. To connect an agent, see the skill `setup` |
| `npm run combine <name> [-- --partial \| --all]` | kind `combine` with `"partial": true` or `"all": true` (shot storyboards; needs approval like `make`): only the combining step, no narration and no quality check |
| `npm run lean-make <name>` / `npm run qa <name> [-- --preview]` / `npm run pace <video>` | kind `lean` (`"from"`, `"to"`, `"noSound"`, `"scale": 0.5`; talking-head only, writes `out/lean/cut.mp4`), kind `qa` (`"preview": true` before the make), kind `pace` with `"file"` |
| `npm run theme-test -- <theme> [--script <file>]` | kind `trial` with `"theme"` and `"script": ["one line per shot", …]`, on a project named `trial-<theme>` (create it first; classic built-in themes only) |
| `npm run style -- from <file or link> --name <name>` / `use` / `show` | kind `style` with `"reel"` (uploaded) or `"url"` (a public link) and `"styleName"`; then `contentskills_list_styles`, `contentskills_save_reference_style`, `contentskills_use_style`, `contentskills_delete_style`. A storyboard names one with `"style": "<name>"`, the profile with `"style": "profile"` |
| `npm run clip <name> <url> [-- --name <file> --quote "<passage>" --selector "<css>"]` | kind `clip` with `"url"`, `"source"`, `"quotes": [...]`, `"selector"`: capture a public article or post into `sources/` with where every word is, for `overlays/source-clip` (`video-rules`, "Showing a source") |
