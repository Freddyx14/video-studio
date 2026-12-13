# ContentSkills reference (hosted)

The technical reference: storyboard formats, job kinds, walkthroughs and checks. The storyboard and plan formats are
the same as in the open-source repository, because the same pipeline runs them. What differs is how you reach it:
there is no shell and no local folder. An agent calls the MCP tools (`contentskills_…`), the user reviews and approves
in the web app, and render workers run the pipeline. Paths such as `out/cut.mp4` are paths inside a project, as
`contentskills_list_files {name}` lists them. The method is in the playbooks `make-video` and `video-rules`
(`contentskills_get_skill`).

**Every job works the same way.** `contentskills_start_job {name, kind, …}` returns a `jobId` at once; call
`contentskills_get_job {jobId}` about every 20 seconds until `status` is `succeeded` or `failed`. A finished job lists
what it made in `outputs` (each with a link that works for an hour; fetch the job again for fresh ones), a failed one
says why in `error` and `log`. One job per project at a time: a job started while another is queued or running there is
refused, except `patch`, which waits in line (see The review page).

## The pipeline

**1. Storyboard / script** — the project's storyboard. Read it with `contentskills_get_project {name}`, write it with
`contentskills_create_project {name, storyboard, plan}` or `contentskills_save_storyboard {name, storyboard, plan,
expectedRevision}`. A list of shots. Each shot has the
line being said and several **candidates**: alternative library pieces that could illustrate it.
Write more candidates than you need; the rough draft is where the usable ones get chosen.

```json
{
  "title": "Five ways creators earn",
  "captions": "box-highlight",
  "voice": {"provider": "kokoro", "voice": "af_maple", "speed": 1.0},
  "shots": [
    {"id": "hook", "title": "One way to get paid?", "narration": "Most creators only know one way to get paid.",
     "candidates": [
       {"visual": {"piece": "three/hero-knot"}},
       {"visual": {"piece": "three/palm-horizon"}},
       {"visual": {"piece": "lottie/pulse-rings"}, "background": {"piece": "three/particle-wave"}}
     ]}
  ]
}
```

Per shot: `id`, `narration`, optional `title` (headline) and `duration` (seconds; otherwise the
length of the narration). Per candidate: `visual` (with optional `props`, your data), optional
`background` (a full-frame piece behind everything), optional `overlay` (a see-through full-frame
graphic drawn over the background and under the visual, usually one of the theme's `overlays/`
pieces; a list draws several, in order, e.g. a headline band plus a meter below it), optional `effect`, e.g.
`{"name": "whip", "amount": 0.7, "where": "in", "seconds": 0.4}` — `where` is `in` (fades away
after the cut), `out` (builds toward it), `pulse` (swells mid-shot) or `all` — and `status`,
which the rough draft fills in.

- **The check runs on every save.** `contentskills_create_project` and `contentskills_save_storyboard` confirm every
  piece, caption style and effect exists and return `problems` (what to fix) or `runningOrder`. There is no separate
  check job. Pass `expectedRevision` from `contentskills_get_project` so a change the user made meanwhile is not overwritten.
- Job kind `qa` checks the finished video; `qa` with `"preview": true` checks before it is made. See **Quality checks** below.
- Job kind `voice` (no other inputs) narrates each shot into `voice/`, with
  word timings. Until then, timing is estimated from the word count. Only shots whose line
  changed are re-narrated. The built-in Kokoro voice (`"provider": "kokoro"`) is free. `"provider": "elevenlabs"` is a
  paid voice billed to the user's own ElevenLabs key: the job is refused until they have added it under "Connect and
  settings" (`/settings`) in the web app. It works on shot storyboards only; a talking-head video brings its own voice.
- Job kind `voice` with `"recording": "voice/<file>"` narrates the video with the user's recording. Upload it first
  (`contentskills_create_upload_url {name, path: "voice/take.mp3", contentType}`, PUT the bytes, then
  `contentskills_complete_upload {name, fileId}`). They read the script aloud in one
  recording (stumbles and retakes are fine): the recording is transcribed with the Whisper model on the service, each line is
  found in it, and it becomes the video's voice track with only discarded takes, ums and long pauses taken out. The
  shots and captions follow their words. A line it cannot find is listed in the job's `log` with what it heard, and they can record just
  that line again: `"shots": ["<shot id>"]` re-does only those shots from a new recording, `"accept": ["<shot id>"]`
  takes those shots as heard, and `"list": true` only prints how the recording fits the script.

**2. Rough draft** — the project page in the web app, `/projects/<name>` (the `reviewUrl` every project tool
returns), Storyboard tab. The storyboard plays live in the
browser with captions and narration; nothing is rendered, so a saved storyboard shows on reload. In the live preview the user clicks a
candidate to see it in the frame, and marks it **draft**, **usable** or **rejected**. When a shot
has more than one usable piece, **use this one** chooses which goes in the cut (otherwise the
first usable one does). Marks are saved back into the storyboard: a candidate's `"status"` and the shot's `"pick"`
(the candidate's index). An agent sets the same two keys itself with `contentskills_save_storyboard`.

**3. Combine usable** — job kind `combine` assembles the picked usable piece of every shot
into `out/cut.mp4`, applies effects (to the visual only, so captions stay sharp)
and lays the narration underneath. It stops if a shot has no usable piece yet; `"partial": true` leaves
such shots out, `"all": true` uses their first candidate that is not rejected. Full
1080×1920 by default; `"scale": 0.5` makes a half-size draft, and `"noCache": true` draws every frame again. It is
only the combining step (no narration, no quality check), for shot storyboards, and needs the user's approval like
`make`, which runs it as one of its steps.

**Fast path for simple footage videos** — job kind `lean` renders a footage project whose
storyboard uses no zooms, layouts, storyboard effects, shader transitions, footage look or
`"behind": "person"` graphics in one headless-Chrome session, streaming the drawn frames straight
into an ffmpeg overlay over the footage: no per-frame cache keys, no PNG frame cache, no Python
composite pass and no quality-check gate. It writes `out/lean/cut.mp4` (the stock
`out/cut.mp4` is never touched), mixes the sound with the stock sound pass, and refuses —
with a message pointing back to `make` — any storyboard it cannot reproduce faithfully. It needs a valid storyboard
but no approval. Inputs: `"scale": 0.5`, `"from"` / `"to"` (seconds, to draw one stretch) and `"noSound": true`.
Not available in the hosted service: `--frames-dir` (the graphics frames only); use job kind `frames` to look at frames.

Job kind `make` runs check, voice, combine and the quality check in one go. It makes `out/cut.mp4` only from a
storyboard the user approved on the project page (below). There is no approve tool: only the user approves, in the web
app. When a save returns no problems, send them `reviewUrl` with a short beat-by-beat summary and stop; `make` is
refused until they have approved. The approval belongs to the storyboard as it was approved: editing a storyboard
before the first video withdraws it, and `approval` in `contentskills_get_project` says where it stands (there is no
revoke tool). Section previews need no approval; a re-make draws only the frames that changed, and
job kind `preview` makes one section for a quick look (see Sections, fast re-makes and section previews). Job kind `stills`
writes one image per shot showing every candidate (`out/review/`), then runs the preview quality check; record the decisions as
`"status"` and `"pick"` in the storyboard.

A completed quality check with failing findings normally makes the `make` job end as `failed`. Pass
`"qaWarn": true` to finish successfully in that case, and only when the user accepts the findings. The check still lists its fixes in the `log`
and records `FAIL` in `out/make-status.json`. The video is kept either way. A quality check that cannot start or complete still fails the job.
`"noCache": true` draws every frame again, whatever was kept from earlier makes.

**The project page: notes and approval before the video.** `/projects/<name>` in the web app, Storyboard tab (My
videos, `/`, lists the projects). The step between "make a video" and the
video itself: the real picture plays live from the storyboard with the narration, next to one card per scene (its
line, its piece, a still). The user writes a note on any scene; notes are kept with `"stage": "storyboard"`, and they
press "Send my notes" or tell their agent "apply my storyboard notes".
The agent reads them with `contentskills_list_notes {name, status: "open"}`, changes the storyboard
(`contentskills_save_storyboard`), marks each note done with what changed (`contentskills_update_note {name, id,
status: "done", reply}`), and the page shows the new
version. When every scene is right, **Approve and make the video** records the approval and makes the video right there
(full size, or a quick half-size draft); then the finished video is under "Review the video" on the same page.

**Sketch.** Job kind `sketch` draws the whole storyboard as one still page, for the agent's own check of the layout: `out/sketch/storyboard.html` (and `storyboard.jpg`, one image of the page), linked in the job's `outputs`. Each
panel is the real picture at that moment — the same pieces in the same positions as the finished video — drawn as
pencil line art, with the speaker's face (red, keep clear), the app safe zone (blue) and each placed graphic's box
(orange, numbered to the list under the panel). Shot storyboards get one row per shot with every candidate side by
side (rejected ones faded, the pick starred); footage storyboards get a panel each time a graphic appears or the
layout changes, with the words being said. It takes about 20 seconds. Change the storyboard, sketch again, then send it for approval.

The two walkthroughs below are the open-source repository's `examples/`. To open one as a project of the user's own,
create a new, empty project and start `contentskills_start_job {name, kind: "example", example: "faceless-ai-voice"}`
(or `"talking-head"`); the user can do the same with "Open an example video" on the My videos page. Read them for the
method; each step says how it is done here.

### Walkthrough: a faceless video with an AI voice (`examples/faceless-ai-voice/`)

A 42-second, five-step how-to with no camera footage: 24 shots, one per spoken phrase, narrated by an AI voice, with a
small mushroom presenter talking along at the bottom.

1. **Script.** The words, with every claim checked against this reference. Short lines, one idea each.
2. **Look.** A dark Claude-app field, an ivory middle
   stretch, one line of caption at the top with the key word highlighted. That is the `minimal` theme (`charcoal` and
   `claude` modes) plus the Claude app kit (theme `ui/claude`) for the terminal, the prompt and the work log.
3. **Voice.** One take of the whole script from a paid ElevenLabs voice at 1.1x. In the example a local script
   (`split-voice.py`) transcribed it, lined the script up with it and cut one clip per shot in the middle of each pause
   (`"voice": {"provider": "recorded"}`). Here that is job kind `voice` with `"recording"`: upload the take to
   `voice/` and the job cuts it to the script. The free route is job kind `voice` with no recording: it narrates every shot with Kokoro
   and gives real word timings too.
4. **Storyboard from a script.** In the example `build-storyboard.mjs` writes the storyboard. Not available in the
   hosted service: build scripts; write the storyboard JSON yourself and save it with `contentskills_save_storyboard`.
   Each shot has its narration, the piece
   that draws it, and beats timed to the word that triggers them (look the word's start up in
   `voice/voice.json`, which the voice job writes; `contentskills_list_files {name, prefix: "voice/"}` links it): a stamp, a tile, a tick. `"lead": 0` makes each cut land on the first word; `"emphasis"` marks
   the caption words; `"camera"` adds a slow push and a kick on stressed words; `"sounds"` puts an effect on each beat.
5. **Extras.** A music bed goes under the voice with `"music": {"name": "<id>"}` once the user has added one of their own (none ship): `contentskills_add_music`, or "Connect and settings" in the web app. `"presenter": {"name": "mushroom", …}` is the
   character: its mouth follows the narration, and `room` scales the graphics so they sit above it. The hook's wall of
   clips is made from the user's own videos (in the example by a local `make-clips.sh`; here, upload the clips to `assets/`).
6. **Audition and check.** Save the storyboard (the check runs), then job kind `stills`: one image per shot, candidates side by side.
7. **Project page, approval, make.** The user watches the storyboard on `/projects/<name>`, leaves a note
   on any scene, then presses "Approve and make the video". The `make` job narrates, draws, mixes and runs the quality check.

### Walkthrough: a talking-head video, in and out of GTA6 (`examples/talking-head/`)

One raw take of someone talking to their phone, 80 seconds long, edited down to 36 seconds in the GTA6 theme. The idea
of the edit: the speaker keeps stepping into a GTA6 world (cel-shaded, sunset grade, a 3D scene behind them that shows
what they are saying) and back out to the real kitchen, where the real tools are the proof. It has 18 graphics, 16
effects and 16 layout changes.

1. **Cut.** Upload the raw take to `raw/` (`contentskills_create_upload_url`, then `contentskills_complete_upload`).
   Job kind `cut` with `"raw": "raw/take.mp4"` and `"list": true` prints the transcript and what it would remove, in the job's `log`.
   Run it again without `list` to apply the cut. Pauses, fillers and false starts go: 79.7 s becomes 36.2 s in 13 cuts, levelled and
   normalised to the voice level in settings. It writes `edit/clean.mp4`, `edit/words.json` and `edit/edl.json`.
2. **Prepare.** Job kind `footage` takes `edit/clean.mp4` and `edit/words.json`,
   finds the face at every moment (`faces.json`) and writes a starter storyboard in the theme the project's
   storyboard names in `"theme"` (`gta6` here). The job takes no theme input of its own.
3. **Storyboard from the words.** In the example `build-storyboard.py` writes the storyboard with every time taken from
   `words.json`; here, read the words with `contentskills_get_words {name}` and write the storyboard yourself.
   It has 14 sections, each with a job: hook, demo, proof, contrast, turn, payoff, ask.
4. **In and out, on the words.**
   - **In:** three effects start together on a word, `cel_shade`, `sunset_grade` and `pop_flash`, and a `three/` scene
     plays behind the speaker: billboards showing their own reels (`three/reel-billboards`), a chase under police
     lights when they say "sirens" (`three/cop-chase` with `cop_lights`), a city of screens switching on for "posted to
     nine platforms" (`three/screen-city`).
   - **Out:** a hard cut back to plain footage, with the real thing on screen: the Claude Code terminal
     (`"theme": "ui/claude"`), a recording of this video's own storyboard page (`ui/reel-kit`, `overlays/screen-scroll`),
     the Instagram comment-to-DM card (`ui/instagram`).
   - The video opens on `gta6_poster`: a game-cover poster of the speaker with the hook in bold type, which snaps live.
   - `layouts` change the framing at every sentence, so no two neighbours look the same; `captions` (`panel-pop`) run
     throughout, and `captionTrack` moves them where a graphic needs the room.
   - Sounds are placed automatically from the cuts, layouts and graphics; there is no music bed.
5. **Check and approve.** Save (the check runs), job kind `sketch`, then the project page for the user's approval.
6. **Make, then review.** Job kind `make` writes `out/cut.mp4` and runs the quality check (nothing on the face, captions
   in the safe zone, loudness). Under "Review the video" the user marks what to change; each note re-makes only its own
   section (job kind `patch` with `"section"`, and `"label"` and `"marks": ["m3"]` for what changed and the notes it answers). This video took 19 notes and 6 kept versions (`out/cut-v1.mp4` to `cut-v6.mp4`).
   `contentskills_get_history {name}` lists the section changes and the kept versions; job kind `undo` (`"change"`: an id, or `"last"`) takes one back.
7. **Trims.** Four stretches of dead air found on the review page were cut from the finished video without a re-make
   (`edit/trims.json`; job kind `trim` with `"cuts": [{"start", "end"}]`, seconds on the current video); every graphic stayed on its word.
8. **Finish.** "Finish video" on the project page copies the approved version to `out/final.mp4`. Only the user can
   finish or reopen a video; there is no tool for it.

### Footage projects

A recorded clip — a talking head — is a different kind of storyboard: the footage runs the whole
time and theme graphics are superimposed on it.

```
contentskills_start_job {name, kind: "footage"}   # prepare the cut clip, find the face, write a starter storyboard in the project's theme
contentskills_start_job {name, kind: "make"}      # -> out/cut.mp4, with the clip's own audio (after the user's approval)
```

`footage` works on the cut take (`edit/clean.mp4` with `edit/words.json`, from a `cut` job). For a clip that is
already edited, or too short to cut, pass `"uncut": true` and `"video": "raw/<file>"` (an uploaded clip under `raw/`,
`assets/` or `voice/`): it is transcribed on the service with faster-whisper (`small.en`, word timings).
Job kind `transcribe` with `"file"` does only that: it writes `transcript-<file name>.json` in the project, or with
`"replaceWords": true` the project's own `words.json`. The format is
`{"words": [{"text", "start", "end"}]}`, seconds. Read and correct the project's word timings with
`contentskills_get_words {name}` and `contentskills_save_words {name, words}` (the whole list, in order); that is also
how you supply a transcript of your own.

**A raw recording gets cleaned up first.** Job kind `cut` turns the take as shot into a tight clip and
writes everything into the project's `edit/`:

```
contentskills_start_job {name, kind: "cut", raw: "raw/take.mp4", list: true}                 # numbered transcript, with what would be dropped (in "log")
contentskills_start_job {name, kind: "cut", raw: "raw/take.mp4", drop: "12-15,40", keep: "3-4", gap: 0.3}
contentskills_start_job {name, kind: "footage"}
```

Inputs of `cut`: `raw` (the uploaded take, under `raw/`), `list`, `drop`, `keep` (word numbers from the listed
transcript: `12-15,40`), the planner's dials `gap`, `padEnd`, `padIn`, `padOut` (seconds), `tight` (0 to 100) and
`lufs` (the loudness to level to), and `relevel` (`true` redoes only the sound of the cut that exists, with an
optional `lufs`; picture and timings stay; run `footage` again afterwards). Not available in the hosted service:
giving `cut` a `words.json` of your own; it always transcribes the take. Correct the words afterwards with
`contentskills_save_words`.

- **Picture:** dead air at both ends and every pause longer than `gap` (0.3 s) becomes a jump cut.
  Filler words (um, uh; "like" / "you know" only when set off by commas), stutters and repeated takes
  (the last take of a restarted phrase is kept) are dropped; `drop` / `keep` with word numbers are
  the editor's own decisions. In and out points follow the sound itself rather than the recogniser's
  word times, with 0.07 s / 0.1 s of padding, on whole frames, and an 8 ms audio fade either side.
- **Sound:** 80 Hz high-pass, then two-pass `loudnorm` to the user's voice level (`audio.voiceLufs` in settings, −14 LUFS by default) with true peak ≤ −1.5 dB, measured again afterwards.
- **Files:** `clean.mp4`, `words.json` (timings on the new timeline), `raw-words.json`, and `edl.json` — the edit
  decision list: each kept segment's source in/out and new time, the cut points, what was removed and why,
  and loudness before and after. Put a punch-in change or an effect on each time in `edl.json`'s `cuts`
  so the jump cuts read as intended. (`contentskills_list_files {name, prefix: "edit/"}` links them.)

```json
{
  "theme": "modern",
  "footage": {"file": "footage.mp4", "duration": 10.4, "look": {"name": "cool_grade", "amount": 0.7}},
  "zooms":   [{"start": 2.4, "end": 5.1, "scale": 1.18}],
  "effects": [{"name": "rgb_split", "at": 0, "seconds": 0.35, "amount": 0.9}],
  "overlays": [
    {"piece": "hud/viewfinder", "start": 0, "end": 10.4},
    {"piece": "hud/counter", "start": 0.5, "end": 2.3, "props": {"value": 5, "label": "WAYS TO MAKE MONEY", "y": 400}},
    {"piece": "d3/radar", "start": 7.8, "end": 9.3, "cutaway": true}
  ]
}
```

An effect entry may carry `"props": {…}`, options for effects that take them (the Signature effects; others ignore it),
e.g. `{"name": "gta6_poster", "at": 1.2, "seconds": 3, "where": "all", "amount": 1, "props": {"text": "FIVE WAYS|TO GET PAID"}}`
or `{"name": "color_grade", …, "props": {"grade": "warm"}}`; a footage `look` may carry `props` too. The pipeline adds the
effect's `seconds` and `fps` to them. Every option has a default.
Effects change the footage only, so captions and graphics are never reframed or distorted; add `"layer": "all"` to an effect to make it hit the whole picture (a glitch that should tear the captions too). Times are seconds into the clip. An overlay with `"offset": 0.4` is already that many seconds into its animation when it appears (a first frame that is fully formed); one whose `end` is past the clip's end is simply still up on the last frame. An overlay is full-frame by default; `"region": {x, y, width, height}`
floats a diagram in part of the frame, and `"cutaway": true` shows it full screen while the voice
and captions carry on. Zooms push in toward the speaker's face, which `faces.json` tracks; they ease
in and out over `ramp` seconds (0.22), or set `rampIn` / `rampOut` separately — `0` is a hard punch,
for a zoom that starts or ends on a jump cut.
`examples/talking-head/` in the open-source repository is the worked example (the talking-head walkthrough above): its
storyboard uses everything below.

**Layouts: moving the clip itself.** `"layouts"` puts the footage in a window — a card, half the frame,
a small picture-in-picture, two windows side by side — and animates from one arrangement to the next.
Each entry holds until the next one:

```json
"layouts": [
  {"at": 0,    "x": 210, "y": 330, "width": 660, "height": 800, "shadow": 1, "ramp": 0, "backdrop": "#F1EEE8"},
  {"at": 0.9,  "to": "full", "ramp": 0.3},
  {"at": 3.2,  "to": "card", "backdrop": "blur"},
  {"at": 11.6, "to": "split", "ramp": 0.3},
  {"at": 13.7, "to": "full", "ramp": 0.25, "ease": "glide"}
]
```

- `to` is a preset: `full`, `card`, `top`, `bottom` (half the frame, graphics in the other half), `pip`, `split`
  (two windows; the second shows the clip without the look or effects, for a before/after). Any of `x`, `y`, `width`,
  `height` (frame pixels, 1080×1920), `rotate` (degrees, for a tilted card), `radius`, `shadow` (0–1), `border` (px, a white
  hairline frame), `zoom` and `second: {x, y, width, height, raw}` override the preset, or describe a window without one.
- The clip always fills its window (cropped, never stretched). `face: [u, v]` says where in the window the speaker's face
  sits (default a little above the middle), so the face track still steers the crop; zooms push in inside the window.
- `ramp` is the move's length in seconds (0.3; `0` is a hard switch for a jump cut) and `ease` its feel: `glide` (fast arrival,
  long settle — the default), `smooth`, `linear` or `back` (a small overshoot).
- `backdrop` is what shows around the window: `"blur"` (a blurred, enlarged, dimmed copy of the clip — the default) or a
  `"#rrggbb"` colour. Graphics sit on it like on footage; an overlay with `"behind": true` is drawn under the window instead.
- `props.locate` (what face-following pieces use) reports the face where it ends up after zooms and layouts. It takes the
  video's time: a piece asks `props.locate(props.origin + t)`, where `props.origin` is the video's time at the piece's own
  0. `props.at` is never overwritten: it stays the piece's own (a delay before it animates).
- The draft player and the combiner both place the picture with `panesAt()` in the pipeline's `timeline.js`, so they agree.
  Storyboards without `"layouts"` are composited exactly as before.

**Behind the person, and the slice exit.** Two options on any overlay, in any theme:

```json
{"piece": "text/headline-slam", "start": 2.3, "end": 4.4, "behind": "person", "exit": {"type": "slice", "at": 1.7},
 "props": {"lines": ["ZERO", "CUTS"]}}
```

- `"behind": "person"` draws the overlay over the clip but behind the speaker: when the video is made, the person is cut out
  of each frame (`person_mask`, the same segmenter the lighting effects use) and stays in front.
  A tall title card fills the frame, so it becomes a coloured card behind the person. (`"behind": true` is unchanged: under
  the clip's windows in a layout.) The draft player has no cut-out, so the live preview shows these overlays in front (the list
  marks them); job kind `frames` and the made video show them behind. It costs a third graphics picture and one person
  cut-out per frame, only on frames where such an overlay is on screen.
- `"exit": "slice"` (or `{"type": "slice", "at": <seconds into the overlay; 60% of it by default>, "angle": <degrees; -9>,
  "y": <0..1 down the overlay's box>}`): at `at` the piece holds still, a bright cut line draws across it (0.14 s), then the
  two halves slide apart along the line's normal and leave the frame (0.45 s, eased). The line goes through the middle of
  the overlay's box (its `region`, or the whole frame); behind the person it defaults to just above the head. Works for
  title cards and any other piece, alone or with `"behind": "person"`; the made video matches the preview frame for frame.
- The older `text_behind_slice` footage effect still works, but it has one fixed look whatever the theme.

**A second theme as an accent.** An overlay, an effect, a transition or a caption-track entry may name its own theme —
`{"piece": "text/keyword-slam", "theme": "gta6", …}` — and is then checked against, and loaded from, that theme.
Everything else stays in the storyboard's theme. Use it sparingly and on purpose (see the `video-rules` playbook).

**Captions that change along the way.** `"captionTrack": [{"start": 7.8, "end": 11.6, "style": "kinetic-ink"}]` switches
the caption style for a while (dark captions while the backdrop is light, say); an entry may also carry `"theme"`,
`"dy"` (move the captions by this many pixels, eased), `"tone"` (the words spoken in it take that tone, e.g. `"light"` for dark
ink over a light backdrop; only styles that know tones act on it, today the minimal theme's) or `"hide": true`. `"emphasis": {"9": 2, "14": 1}` marks words by
their number in `words.json` (a list of numbers works too): styles that know about emphasis draw them larger, and level 2
puts the word on screen alone. `"captionBreaks": [27]` starts a new caption phrase at that word.

**Numbers that are true by construction.** Every overlay receives `props.project`: the counts of this very storyboard
(`graphics`, `effects`, `transitions`, `zooms`, `layouts`, `sounds`, `duration`) and, when a piece asks with
`"use": "project"` and the clip came through a `cut` job, its edit decision list (`edl.before`, `edl.after`, `edl.cuts`,
`edl.segments`, `edl.pauses`), plus `changes` and `pace`: the authored changes of the edit (`authoredEvents()` in
the pipeline's `timeline.js`: jump cuts, zoom changes, effects, transitions, layout moves, graphics and the cues inside them, merged
within 0.15 s) in total and per second. A piece that draws from it cannot go stale or be invented. A d3 card can sit under a small window of the speaker: give it a
`"region"`, `"clear": false` and a layout whose `backdrop` is the card's ground colour.

**Pictures in pieces.** A piece may take picture addresses from the server root (`"images": ["/projects/<name>/storyboard-frames/01-hook.jpg"]`):
it decodes them before `mount` resolves, so `seek(t)` stays pure and frames
render the same every time. A picture of the user's own is uploaded into the project first
(`contentskills_create_upload_url {name, path: "assets/<file>", contentType}`, then `contentskills_complete_upload`,
whose `use` is how the storyboard names it: `projects/<name>/assets/<file>`). Uploads are pictures, video, audio and
JSON only, under `assets/`, `raw/`, `voice/` or `review-shots/`. `overlays/ui-storyboard` shows a project's own stills this way, and `d3/bar-race` takes a `thumb` per item.
`d3/bar-race` prints no figures unless `showValues` is set (`items: [{label, values: [...], thumb}]`, with `prefix`, `suffix`, `decimals` as the formatter);
when a user asks for invented figures, mark them as invented. Not available in the hosted service: a generator script
to carry that comment; say it in the plan beat that uses them and to the user when you send the link.

**Sound effects and music.** The shared library holds short effects: list them with
`contentskills_list_library_items {slug: "shared", category: "sfx"}`. Every one is
synthesized in code, so they can be shared freely. No music ships: the user adds an mp3 (or wav, m4a) they have the
right to use, on "Connect and settings" in the web app or through `contentskills_add_music {slug, name, fileName,
beatAt, seconds, mood}` followed by `contentskills_complete_music` (`beatAt` is where the beat kicks in), and
`contentskills_list_music` lists what they have.

```json
"sounds": [{"name": "whoosh", "at": 3.18, "gain": -14}, {"name": "key_run", "at": 9.12, "gain": -13}]
```

`at` is seconds into the clip, `gain` decibels on the effect (default −14; −10 to −20 sits well under a −14 LUFS voice,
`siren` wants about −24). The `make` job mixes them under the clip's own audio as its last step: the
voice is never normalised or compressed — it is decoded, the effects are added, and it is encoded once — and where voice
plus effect would pass the true-peak ceiling only the effect is dipped for a few milliseconds. The result is measured and
written to `out/sound-report.json` (voice loudness, mix loudness, true peak). The check on save rejects unknown names.

**Looking before rendering everything.** Job kind `frames` with `"mode": "moments", "seconds": [1.0, 8.3, 12.5]` writes the finished picture at
those moments (clip, look, effects, layouts, graphics, captions; not transitions or sound) to `out/frames/`, as one
labelled contact sheet (up to 12 moments). `"mode": "run"` with `"from": 3, "to": 6, "fps": 6` draws a run of frames
(at most 20 seconds); `"mode": "scenes"` (the default) draws the storyboard's frames, one picture per section with no quality check
afterwards (the grid at the top of the project page), and `"mode": "strip"` the whole video at a glance. `"scale": 0.5` draws at half size and `"noCheck": true` skips the preview quality check afterwards.
It is for footage projects (a shot storyboard uses `stills`), takes seconds, not minutes,
and uses the same frame cache as `make` (see Sections, fast re-makes and section previews).

### Sections, fast re-makes and section previews

**Sections** are the named parts of a video. A footage storyboard may list them — seconds into the clip, covering it
from start to end with no gaps and no overlaps:

```json
"sections": [
  {"id": "hook",  "title": "Claude edited this whole video", "start": 0,       "end": 1.7,  "job": "hook"},
  {"id": "reels", "title": "It even knows which reels worked", "start": 18.2333, "end": 20.4, "job": "proof"}
]
```

A shot storyboard names shots instead of times, since its timing follows the narration:
`{"id": "open", "title": "The problem", "shots": ["hook", "pipeline"], "job": "hook"}` — every shot once, in running order.
`id` is lowercase letters, digits and dashes; `title` and `job` (hook, proof, demo, payoff, ask …) are free text.
The check on save validates and lists them. A storyboard without `"sections"` still has sections: they are derived
(`sectionsOf()` in the pipeline's `sections.js`) — one per shot, or for footage from the cuts in the picture (transitions, layout
changes, full-screen cutaways), with long stretches split where a graphic arrives or a sentence ends.

**A re-make only redoes what changed.** Drawing each frame's graphics in headless Chrome is the slow part, and the
picture of a frame depends only on what is on screen at that moment. So `make` keeps its work in
the project's `.cache/`, which the service holds between jobs (it is not among the project's files, and the service
may drop it; the next make then draws everything again):

- `frames/` — every drawn graphics frame (PNG; JPEG for shot storyboards) under a key hashed from everything that can
  affect it: the output size, each graphic on screen with its whole storyboard entry and how far into its animation it
  is, the piece's file and everything it imports, its theme's kit and fonts, pictures its props point to, the project's
  numbers and the face track for the pieces that read them, the caption style with the words of the phrase on screen,
  and the shared drawing code: only what the draft page actually loads to draw, followed import by import from
  the pipeline's draft page (its scripts, `timeline.js`, the shared library modules they import), not the
  whole folder. Change one prop and only the frames that graphic is on are drawn again; edit one piece file (a custom
  theme's, with `contentskills_save_piece`) and only its
  frames are; when the service updates the shared drawing code all are. A change to a Python effect, the quality check
  (its `inspect.js` only measures) or anything the draft page does not load redraws nothing.
- `chunks/` — footage projects: the composited picture (clip, look, effects, layouts, graphics) in half-second chunks,
  each keyed by its frames' graphics, the clip's windows, the effects on them and the code of those effects only.
  The pipeline's `effect_stamps.py` fingerprints each effect by the code it actually runs (its function and every helper and
  constant it reaches in the shared Python and the theme's `theme_effects.py`), so a change to the GTA poster re-makes
  only the chunks the poster is on, and a change to a shared helper only the chunks of the effects that call it. The
  fingerprints are kept in `.cache/effect-stamps.json` until the Python changes. Only changed chunks are composited
  again, several at a time; the chunks are joined with the clip's audio, untouched.
- `passes/` — the joined picture and the transitions pass, each with a stamp of what it was made from, so a change to
  the sounds alone redoes only the sound mix. The transitions and sound passes otherwise run over the whole video (seconds).

It reports what it did — `Graphics: drew 62 of 893 frames (831 reused)` — and when nothing changed it says so and leaves
`out/cut.mp4` alone. `"noCache": true` on a `make` job ignores all of it and draws and composites everything again.
Not available in the hosted service: `--jobs` (how many browsers draw at once) and `CONTENTSKILLS_CACHE_MB` (the cache
size, 3 GB per project, least recently used first); the service sets both.
A frame drawn out of order can differ from the same frame drawn in order by a few pixels at 1–3 levels of 255 (the
browser's repaint): invisible, but a partial re-make is visually, not bit for bit, the same as a full one.

**A quick look at one section.** Job kind `preview` with `"section": "reels"` (or `"section": "18.2-20.4"`, a range of
up to 20 seconds) makes just that stretch, half a second either side so the transitions at its edges are whole, into
`out/sections/<id>.mp4` with the clip's audio and sound effects — and does not touch `out/cut.mp4`. It needs no
approval. What it draws and
composites is kept, so the next full make reuses it. For a shot storyboard a section preview is whole shots.
Not available in the hosted service: a full-size section preview (`--scale 1`); a preview is half size.

### The review page

"Review the video" on the project page (`/projects/<name>`; My videos, `/`, is the list of projects) is where a finished video is
watched and marked:

- The video (`out/cut.mp4`, or an earlier `out/cut-v<n>.mp4` from the version switch) with play, scrub, frame step,
  speed and a loop of the selection.
- A timeline read from the storyboard: the sections with a thumbnail each, and lanes for what is where — graphics,
  layouts, zooms, effects, transitions, sounds, caption styles, the spoken words. It zooms.
- Click a section to select and loop it; drag on the timeline for any range. "Show all rows" opens the lanes.
- Keys: Space plays, ← → move one frame (with Shift, one second), ↑ ↓ move between sections, M writes a note, L loops,
  Esc clears the range.
- On a talking-head video, "✂ Cut start → here" and "✂ Cut here → end" mark a stretch of the section the video is
  paused in, and "Make the cut" starts the `trim` job for the marked stretches.
- For the selection, write a mark: a note, a kind (change / cut / keep / question) and a status (open / in progress / done).
  A screenshot can be attached to a note (`review-shots/…`).

Marks are the project's review notes (ids `m1`, `m2`, … are never reused). An agent reads and answers them with the tools:

```
contentskills_list_notes {name, status: "open"}                              # open notes: id, stage, section, range, kind, note, shots
contentskills_update_note {name, id: "m3", status: "done", reply: "what changed"}   # close a note with a reply (the page shows it)
contentskills_update_note {name, id: "m3", status: "in-progress"}            # when starting on it; status "open" reopens it; "reply" alone answers a question
contentskills_add_note {name, note, start, end, kind, section}               # a change the user asked for in chat, in their words
contentskills_list_notes {name}                                              # every note, whatever its status
```

Several `patch` jobs for one video may be started at once (one per section a note is on): they wait in line and run
one after another, up to 6 jobs queued or running. Any other kind is refused while the video is busy.

Screenshots attached to a note are under `review-shots/`: open them through `contentskills_list_files {name, prefix:
"review-shots/"}`.

### Transitions

Cuts are hard cuts unless a storyboard asks for a transition from the theme's `transitions` category
(`contentskills_list_library_items {slug: "<theme>", category: "transitions"}` lists them, and the Library page,
`/library`, shows them to the user; the check on save rejects unknown names and lists each one in the running order).

```json
{"id": "pipeline", "narration": "…", "transition": {"name": "tile_flip", "seconds": 0.6}, "candidates": []}
```
```json
"transitions": [{"name": "hex_reveal", "at": 7.8, "seconds": 0.5}]
```

On a shot, `transition` is the one INTO that shot from the shot before. In a footage storyboard,
`transitions` sit at a cut in the picture, `at` seconds in — where a full-screen cutaway starts or ends.
A transition is centred on its cut and covers the whole frame: up to the cut the outgoing picture keeps
moving while the incoming one is held on its first frame, after it the reverse. Length and audio never change.

They are GLSL shaders run on the GPU by the pipeline's shader engine (moderngl, offscreen):
pixel transitions are one fragment shader; 3D mesh transitions cut the frame into tiles that a vertex
shader moves in space. All are pure functions of the two frames and the progress. To add one, write a pixel
transition into one of the user's own themes with `contentskills_save_shader {slug, itemId, name, description, code}`:
only `vec3 transition(vec2 uv) { … }` and any helpers before it, returning `getA` at progress 0 and `getB` at progress
1. It joins that theme's `transitions` and is compiled when the video is made; a compile error fails that job with
the message. Not available in the hosted service: adding a 3D mesh (vertex) transition, and running the engine's
self-test (every transition starts on A, ends on B and repeats exactly) yourself.

**A theme's own transitions and colours.** A built-in theme adds transitions without editing the shared engine by shipping
a `transitions/theme_transitions.py` (the same idea as `effects/theme_effects.py`):

```python
PALETTE = {'BG': '#0b1017', 'EDGE': '#efe9dc', 'BACK': '#cbc3ae', 'EDGE_MIX': 1, 'CRIMSON': '#a81e2d'}
PIXEL = {'brush_wipe': 'vec3 transition(vec2 uv) { ... }'}            # fragment shaders
VERTEX = {'book_page': dict(glsl='void displace(inout V v) { ... }', cols=1, rows=1, sub=(48, 1), layers=[(1, False), (0, True)], cull=False)}
```

`PALETTE` recolours the shared transitions for that theme, so `cube_spin`, `tile_flip`, `shatter`, `noise_dissolve`
and the rest can be used in any style: `BG` is the backdrop behind the 3D meshes, `EDGE` the tile rims and the hot
edge of wipes and dissolves (`ACCENT`, `HEAT`, `HOT` are the other glow colours), `BACK` the back of a tile, `GRID`
the backdrop grid (`'#000000'` for none), `EDGE_MIX: 1` paints rims as ink or paper instead of adding light,
`BACK_SHADE: 1` lights tile backs like paper, `VIGNETTE` darkens the backdrop's corners. Anything left out keeps the
shared default. Any other name is a colour of the theme's own, available as a constant in its shaders, which
are written like the shared ones with the same helpers (`ease`, `bell`, `hash`, `vnoise`, `getA`, `getB` …).
The pipeline passes the storyboard's theme folder to the engine (`load_theme`). Not available in the hosted service:
a `theme_transitions.py` (or any Python) in a custom theme, so a custom theme cannot set its own `PALETTE` or `VERTEX`
entries. It inherits its parent's palette, helpers and colour constants, and adds `PIXEL`-style shaders one at a time
with `contentskills_save_shader`.

## Not done yet

- **Effects in the live preview.** Effects, the color grade and transitions appear in the made video, not in the draft player.
- **Review page.** It shows the finished video only; it cannot preview an edit, and its timeline is always the current storyboard (also when an earlier version is playing).
- **Sound effects in the library.** They are listed by `contentskills_list_library_items {slug: "shared", category: "sfx"}` and play in the live preview and in the made video.
- **Layouts for shot storyboards.** `layouts` and the second-theme accent exist for footage projects only.
- **Candidates for footage.** Shot storyboards have candidate pieces per shot; footage overlays are single choices.

## Quality checks

Nothing is done until it passes. Job kind `make` ends with the quality check (job kind `qa` runs it on its own), which checks the finished
`out/cut.mp4`, writes `out/qa.json` and a contact sheet `out/qa.png` (face green, caption yellow or red, safe zone grey),
and fails the job on any FAIL. Every problem comes with a fix in storyboard terms, in the job's `log`. The agent's loop around it
(fix, make again, stop after 5 rounds and ask) is in the `quality-check` playbook (`contentskills_get_skill {id: "quality-check"}`).

**Before the make.** Job kind `qa` with `"preview": true` steps through the draft without rendering (about 20 s for a
10 s clip) and runs the placement, caption and text-size checks. `stills` and `frames` jobs run it at the
end, so problems show up while the storyboard is still cheap to change. Writes `out/qa-preview.json`. Without
`preview`, `qa` needs a finished video.

| Check | Level | What fails |
|---|---|---|
| `captions-on-face` | FAIL | A caption covers more than 3% of the face |
| `captions-safe-zone` | FAIL | A caption outside the app safe zone (top 220, bottom 450, sides 35, right edge x 945 below y 1160) |
| `captions-collide` | FAIL | A caption sits on a graphic |
| `captions-sync` | FAIL | The word being said is not in the caption on screen (more than 3% of spoken frames) |
| `captions-heard` | FAIL/WARN | The finished audio is transcribed again on the service and compared with the captions: words heard but not shown, or shown but not heard (FAIL above 8%) |
| `captions-linger` | WARN | A caption stays up 1 s or more after the words stop |
| `text-size` | FAIL/WARN | Caption letters under 28 px (FAIL) or 34 px (WARN); text in a graphic under 26 px tall (WARN) |
| `text-contrast` | FAIL/WARN | Caption against its own box or outline, or against the picture behind it: under 3:1 (FAIL), under 4.5:1 (WARN) |
| `overlay-on-face` | WARN | A graphic covers over 25% of the face for 0.5 s or more |
| `face-tracking` | WARN | No face track for over 30% of the frames |
| `format` | FAIL/WARN | Not portrait, under 3 s (FAIL); not 9:16, draft size, odd fps, over 3 min (WARN) |
| `audio` | FAIL/WARN | Silent, or more than 7 LU under / 4 LU over the user's voice level (`audio.voiceLufs`) (FAIL); more than 4 LU under / 2 LU over it, true peak above -0.5 dBFS, loudness range over 10 LU, silence before the first word, pauses over 1.5 s (WARN) |
| `picture` | WARN | Black frames, or nothing moving for 2 s or more |

Audio and picture checks, `captions-heard` and contrast against the picture need the finished video, so they run only
after the make. Face and graphic checks apply to footage projects; shot videos get the caption, text and media checks.
Full-screen cutaways are skipped by the face checks.

**How captions keep clear.** In footage projects each caption phrase picks a spot: the
bottom of the safe zone, under the chin, above the head, then smaller sizes. It re-checks every frame and jumps to a
clear spot if a graphic or the face moves into it. With no clear spot it gives up the safe zone first, then overlap with
graphics, and never the face. `"captionPlacement": "fixed"` keeps each caption style's own position; a caption wider than the app safe zone there (a very long word) shrinks about its own centre to fit it. `"noVoice": true` says nobody speaks (the reaction-demo template: music only, or no sound until one is added in the app), so the voice level and the silence checks are skipped. `"captionsOnGraphics": true` says the captions sit on a graphic on purpose (the watchlist template runs them inside its media window), so `captions-collide` is not checked; every other caption check still is. A caption word written differently from how it is said carries what is heard: `{"text": "/poster", "start": 1.4, "end": 2.3, "solo": true, "spoken": ["slash", "poster"]}` in `words.json` (`solo` keeps it a caption of its own), and `captions-heard` counts those heard words as shown. Write such a word with `contentskills_get_words` and `contentskills_save_words` (fields beyond `text`, `start` and `end` are kept).

**Files it uses.** The `make` job writes `out/layout.json` (face, caption box, words, size and colours on every frame,
and the words the captions come from) and, for footage, `out/occupancy.json` (where graphics are drawn, 5 times a
second; reused until the storyboard, faces or words change). `out/heard.json` caches the transcript of the finished
audio. `contentskills_list_files {name, prefix: "out/"}` links them.

**A re-check only redoes what changed.** After a re-make, the per-frame measuring re-measures only the frames whose
picture changed: each frame's record is kept under the same graphics key the make uses,
plus the frame number, the face/zoom/layout track and the measuring code (in `out/.layout-frames.json`), and it prints `measured 40 of 1399 frames`.
The transcript is reused when the finished audio is identical (a fingerprint of the decoded sound in
`out/heard-audio.txt`), so a picture-only note does not listen to the whole video again. The format, loudness and
black/frozen-picture checks still run over the whole file (seconds). Measuring happens in the worker's browser; the checks are the pipeline's own.


## Split-screen avatar videos (recipe)

The avatar (the user's clip, or an AI avatar clip) fills the **bottom half**, the **captions run along the middle divider**, and
**animated graphics play in the top half**.

```
┌──────────────────────┐
│   animated graphics  │  top half: one graphic at a time, in a fixed region
│     (chart, list…)   │
├──── CAPTIONS HERE ───┤  middle divider
│                      │
│        avatar        │  bottom half: the clip, cropped to fill, face kept in frame
│                      │
└──────────────────────┘
```

The user asks, e.g. *"Make a split-screen video from avatar.mp4: graphics on top, captions in the middle, modern theme."*
Under the hood:

1. Upload `avatar.mp4` to `raw/` (`contentskills_create_upload_url`, `contentskills_complete_upload`), then job kind
   `footage` with `"uncut": true, "video": "raw/avatar.mp4"`: transcribes the clip and tracks the face. (A raw take goes through `cut` first.)
2. Set up the storyboard with these parts and save it with `contentskills_save_storyboard`:

```json
{
  "theme": "modern",
  "captions": "hud-box",
  "captionPlacement": "fixed",
  "captionTrack": [{"start": 0, "end": 10.4, "dy": -509}],
  "footage": {"file": "footage.mp4", "duration": 10.4},
  "layouts": [{"at": 0, "x": 0, "y": 960, "width": 1080, "height": 960, "radius": 0, "ramp": 0, "backdrop": "#05080d", "focus": 1, "face": [0.5, 0.62]}],
  "overlays": [
    {"piece": "d3/odometer",  "start": 0.2, "end": 2.4, "region": {"x": 20, "y": 40, "width": 1040, "height": 900}},
    {"piece": "d3/bar-chart", "start": 2.4, "end": 5.2, "region": {"x": 20, "y": 40, "width": 1040, "height": 900}}
  ]
}
```

   - **`layouts`** puts the clip in a window covering the bottom half (y 960–1920): a 50/50 split. `"focus": 1, "face": [0.5, 0.62]` sets where the face sits in that window.
   - **Each overlay's `region`** makes its graphic fill the top half. Give every graphic the same region and back-to-back times, so one replaces the next.
   - **`captionPlacement: "fixed"` with `captionTrack` `dy`** moves the captions to the top of the avatar half, just under the divider, and stops them jumping around to avoid the face.
3. Job kind `sketch`, or job kind `frames` with `"mode": "moments", "seconds": [1, 4, 8]`, to check the layout.
   The positions above are tuned for Reels/TikTok: the app covers the top 220 px, 35 px each side, the button column (right of x 945) below y 1160 and the bottom 450 px.
   The `make` job runs a quality check that fails if captions land on the face or outside those areas.

> **Note:** the pipeline currently crops all footage to 9:16 when preparing it, so a 16:9 avatar clip loses its sides. Full 16:9 support is not built yet.
4. Send the user `reviewUrl` and stop. After they approve, job kind `make` → `out/cut.mp4`.

## Running it

Nothing is installed on the user's machine and nothing runs there. The agent connects to the ContentSkills MCP server
(the "Connect and settings" page, `/settings`, shows the line for the user's setup; the first tool call signs them in,
or they create an API key on that page) and calls the tools. Narration, transcription, effects and video output run on
the service's render workers, which have the pipeline's tools: the Kokoro voice model, the Whisper `small.en` speech
model and a headless Chrome.

## Server and editor

There is no local server and no port. The user works in the web app; the agent sends them the link a tool returns
(`reviewUrl`, or the Brand Studio link from `contentskills_open_brand_studio`).

| Page | Address | What it is for |
|---|---|---|
| Library | `/library` | Every piece of a theme; themes, UI kits, captions, effects and transitions, and the user's own themes. |
| My videos | `/` | The list of projects, each with a preview, and filters (All, In progress, Finished, Archived). |
| A project: Storyboard | `/projects/<name>` | The storyboard playing live, nothing rendered. Shot videos: pick and mark candidates (draft / usable / rejected, **use this one**). Footage videos: the clip with its graphics and captions over it. Notes per scene, and **Approve and make the video**. |
| A project: Review the video | `/projects/<name>` | The finished `out/cut.mp4` (or an earlier version) with a timeline of sections and lanes; select a range and leave a mark (change / cut / keep / question). See **The review page** above. |
| A project: Details | `/projects/<name>` | What was made, "Your files" (the user's own upload buttons: a recording of them talking, pictures or clips, a voiceover), all notes, earlier storyboards. The ⋯ menu of the page has Rename, Make a copy, Archive and Delete this video. |
| Brand Studio | `/studio` | The user's brand workspace: the week, carousel styles, video styles. "Add files" uploads reference screenshots or reels, raw clips and an avatar or logo. |
| Gallery | `/gallery` | What the library can make. |
| Connect and settings | `/settings` | Connecting an agent, API keys, the user's profile, "The mix" (music and sound-effect levels, the peak limit), their ElevenLabs key and their music beds. |

How it fits together:

- **Save the storyboard, reload the page.** The project page reads the current storyboard, so a
  change (by the user or by the agent, with `contentskills_save_storyboard`) shows on reload. Every save is a new
  revision; pass `expectedRevision` so the two do not overwrite each other. Marks made in the live preview are written back into the storyboard;
  notes made on the page are read with `contentskills_list_notes`.
- **The live preview is what gets rendered.** The `make` job steps this same draft player frame by frame in headless Chrome, so what
  the preview shows is what the video shows, captions included (they place themselves off the face and inside the safe
  zone). Colour grade, effects, transitions and sound effects are added by the make, not shown in the preview.
- **A job runs the storyboard it was started on**, not one saved while it runs.

## What is where

| Local (open-source) | Hosted |
| --- | --- |
| `library/` | The pieces, organised into themes (unified styles): `contentskills_list_themes`, `contentskills_get_theme {slug}`, `contentskills_list_library_items {slug, category, search}`. For the user, the Library page. |
| `dashboard/` | The web app. There is no local server. |
| `AGENTS.md` | How an agent should work: the `video-rules` playbook (`contentskills_get_skill {id: "video-rules"}`): make videos automatically, keep graphics off faces, one base theme per video. |
| `skills/make-video/SKILL.md` | The agent's playbook `make-video`: workflows, the storyboard standard, sections and fast re-makes, the review loop, pitfalls. |
| `skills/quality-check/SKILL.md` | The playbook `quality-check`: what the quality check checks and how to fix each failure (see Quality checks above). |
| `pipeline/` | Run by the render workers: one job kind per command (`contentskills_start_job`). |
| `projects/` | One project per video (`contentskills_list_projects`, `contentskills_create_project`; `contentskills_update_project {name, newName, archived}` renames or archives one, `contentskills_duplicate_project {name, newName}` copies its storyboard, plan and uploads into a new one). A project is a storyboard; output lands in `out/` (`contentskills_list_files`), review marks are its notes, and what a re-make can reuse is kept by the service. |
| `gallery/` | The Gallery page. |
| `templates/` | Reusable video structures (effects showcase, side-by-side compare). `contentskills_list_templates` says what each spec takes; job kind `template` with `"template"` and `"spec"` builds the project. File paths in a spec are relative to the project (`assets/01.jpg`). |
| `style/` | The user's look (colours, fonts, captions, grade, learned preferences), laid over any theme: `contentskills_get_settings` returns it, `contentskills_save_style {style}` writes it whole, and a storyboard uses it with `"style": "profile"`. A look taken from a reference reel: job kind `style` with `"reel"` (the reel uploaded to `assets/`) or `"url"` (its public link, downloaded by the service; no browser login is used), and `"styleName"` to keep it under a name. The named reference styles (`style/references/<name>/`): `contentskills_list_styles`, `contentskills_save_reference_style {name, style}`, `contentskills_use_style {name}` (makes one the profile, keeping its `prefs`), `contentskills_delete_style {name}`; a storyboard may name one with `"style": "<name>"`. |
| `settings/` | The user's settings over the defaults: `contentskills_get_settings`, `contentskills_update_settings {own}` (send every value they should keep). |
| `.tools/` | Does not exist: the workers have the tools. |
| `.env.local` | The user's ElevenLabs API key (paid voices, `"provider": "elevenlabs"`) is added by the user under "Connect and settings". Never ask for it in chat. |

## The library: themes

A **theme** is one unified style, so different themes make different kinds of videos while every
graphic inside a video matches. Each theme has one category per kind of item
(`contentskills_get_theme {slug}` lists them with how to use each; `contentskills_list_library_items {slug, category}` lists the items). The Library page switches between themes, and a storyboard
names its theme (`"theme": "gta6"`).

| Theme | Look |
| --- | --- |
| `modern` | Fast editorial opener: near-black charcoal canvas around full-bleed vertical pictures, colour only from the footage; staggered strips, mosaics, slot reveals. The default. |
| `gta6` | Comic-panel coastal sunset, inspired by GTA VI cover art: angled panels with pale gutters, pink-violet-orange skies, ink outlines, chunky gradient lettering. |
| `minimal` | Quiet product-launch explainer: one hero object on near-black (or warm light grey), the caption is one line at the top revealed word by word (bold, italic-serif or blue-highlight emphasis), Apple-like cards, chips, gauges and ticking numbers. Full-frame `scenes/` timed to the voice. |
| `editorial` | Magazine page: colours measured on the footage (daylight paper, aubergine ink, wine, blush), a condensed high-contrast serif with an italic accent word, Didone numerals, small tracked labels, hairline rules and folios; text rises behind a rule, cards glide, soft focus pulls and glides between pictures. Nothing bounces or flashes. |
| `glass` | Polished frosted glass for fast, professional talking-head edits: milky or smoked glass cards with big rounded corners. Extends `fashion`, so it shares that theme's pieces. |
| `fashion` | Footage-first and restrained: one white word at a time, letter-by-letter reveals, soft zoom-blur transitions, framed insets. Also the theme for fast edits: operated mock-UI cards, kinetic type, charts read from the project, hard-hitting cuts. |
| `futuristic` | Sci-fi interface: thin glowing line-work, notched frames, corner brackets, mono readouts; cyan with magenta and amber. |
| `comic` | Classic print comic: flat primary colours, Ben-Day dots, thick ink, bursts, balloons and caption boxes. |
| `lifestyle` | Soft and airy: mint-cream paper, warm ink, tight grotesque with serif-italic and handwriting accents, photo frames. |
| `historical` | Documentary: navy field, torn paper, crimson bars, condensed white capitals, maps and timelines, old-film wear. |
| `grunge` | Soot black with worn white type, orange and lime accents, torn paper, tape, stamps, marker scribbles, stop-motion boil. |
| `horror` | Near-black slate, bone-white condensed capitals with one rose-red letter, grain, flicker, camcorder and case-file graphics. Mood only. |
| `lines-of-light` | Thin lines of light on near-black and deep teal haze: every line has a white core with a red and a blue echo; timelines, waveforms and wireframes drawn in light. |
| `psychedelic` | UV blacklight poster art: AI-painted grounds (space sky with a ringed planet, moonlit mushroom forest, jellyfish, sparkles) animated by code; Poppins Bold lettering with a dark navy body, thin cyan rim and magenta glow; highlighter yellow on the one emphasised word. Extends `fashion`; also ships Borumi compositions. |
| `chalkboard` | A maths classroom blackboard: deep green slate with eraser smudges and chalk dust; fat chalk-marker capitals and Caveat handwriting in white chalk, yellow for emphasis, sky and pink for a second and third thing; printouts taped to the board and marked up in chalk; equations and graphs that draw themselves. Extends `fashion`. |

What each theme contains (overlays live in `panels/` in gta6, `scenes/` in minimal, `hud/` in futuristic, `overlays/` elsewhere; the Library page calls them all Overlays). The 11 Effects (set pieces) are shared by every theme and not counted here. `contentskills_list_themes` gives the live counts per category:

| Theme | Overlays | Text animations | Filters | Transitions | Fonts | Captions | D3 | Three.js | Lottie | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `modern` | 15 | 19 | 24 | 11 | 12 | 6 | 10 | 6 | 12 | 115 |
| `gta6` | 14 | 19 | 29 | 11 | 23 | 6 | 12 | 8 | 13 | 135 |
| `minimal` | 18 | – | – | 4 | 4 | 1 | – | – | – | 27 |
| `editorial` | 32 | 19 | 26 | 14 | 17 | 7 | 18 | 6 | 13 | 152 |
| `glass` | 33 | 19 | 34 | 18 | 12 | 12 | 16 | 7 | 12 | 163 |
| `fashion` | 33 | 19 | 34 | 18 | 12 | 11 | 16 | 7 | 12 | 162 |
| `futuristic` | 23 | 19 | 34 | 20 | 40 | 4 | 28 | 22 | 35 | 225 |
| `comic` | 16 | 19 | 26 | 15 | 13 | 6 | 12 | 8 | 13 | 128 |
| `lifestyle` | 19 | 19 | 28 | 12 | 13 | 7 | 12 | 7 | 14 | 131 |
| `historical` | 15 | 19 | 31 | 13 | 17 | 6 | 12 | 7 | 12 | 132 |
| `grunge` | 14 | 19 | 30 | 14 | 16 | 6 | 12 | 7 | 16 | 134 |
| `horror` | 16 | 19 | 27 | 15 | 16 | 7 | 12 | 7 | 15 | 134 |
| `lines-of-light` | 14 | 19 | 27 | 12 | 15 | 6 | 12 | 7 | 12 | 124 |
| `psychedelic` | 33 | 19 | 34 | 18 | 14 | 11 | 16 | 7 | 12 | 164 |
| `chalkboard` | 35 | 19 | 37 | 20 | 11 | 5 | 16 | 7 | 12 | 162 |

- **Text animations** (category `text`) are the same 19 pieces in every theme that has them (11 full-frame title cards, 8
  footage overlays), drawn in that theme's style, so a storyboard can switch themes and keep its text.
- **Filters** (category `effects`) and **transitions** can be theme-specific: a built-in theme's `effects/theme_effects.py` and
  `transitions/theme_transitions.py` add to the shared engines without editing them. Not available in the hosted
  service: Python filters or effects in a custom theme; a custom theme uses its parent's.
- **Lighting** (group "Lighting" in every theme's filters): 9 relighting setups for footage of a person,
  spotlight, flashlight, silhouette, projector, neon, golden_hour, under_light, low_key and rim (`light_<name>`). Each frame finds the face (YuNet) and
  cuts out the person (PP-HumanSeg), so the light lands on them. Use like any effect:
  `{"footage": {"look": {"name": "light_rembrandt", "amount": 0.8}}}` or a timed effect per section.
  Previews: the Library page, or `contentskills_list_library_items {slug, category: "effects", search: "light"}`.
- **Effects vs filters.** The **Effects** section (the same in every theme; `contentskills_list_library_items {slug: "shared", category: "signature"}`, catalog id `moments`) holds:
  the signature set pieces — `text_behind_slice`, `gta6_poster`, `reel_flythrough`,
  `ai_prompt`, `edit_preview`, `raw_vs_edit`, `feed_scroll`, `storyboard_pages`, `insights_zoom`, `catalog_grid`, `lines_of_light`.
  Each theme's own effects catalog is shown as **Filters**: a filter changes the shot's look (any length, an amount
  dial); an effect brings its own content (title, cards, reels, a background) and its own few-second timeline, and
  takes over the frame. In a storyboard both are entries in `effects`. Use one as an effect entry spanning
  the moment, with options in `"props"`, `"where": "all"` and `"amount": 1`. The same file holds two looks, `cop_lights`
  (group Lighting) and `color_grade` (group Look), listed in every theme's filters. The person is found with the
  lighting models.
- **Edit effects** (`contentskills_list_library_items {slug: "shared", category: "edit-fx"}`, code in
  `library/_shared/edit_fx.py` with one file per effect in `library/_shared/edit-fx/`): full-frame looks that keep
  the person's cut-out in front — `layers_3d`, `sunset_rise`, `scrapbook_cutout`, `neon_storyboard`, `title_slice`,
  `giant_city`, `schedule_week`; and seven in real 3D (three.js objects in front of and behind the person, with
  shadows on both; `library/_shared/edit3d.py`, one file each in `library/_shared/edit-fx/3d/`, how to write one in its
  README) — `claw_machine`, `foil_inflate`, `gift_unbox`, `glass_shatter`, `block_castle`, `origami_flock`,
  `domino_platforms`, plus thirteen more in the groups Screens (`inbox_bury`, `voice_wall`, `keys_spell`, `windows_snap`,
  `focus_lens`, `route_map`, `relay_slab`) and Art (`marble_statue`, `popart_print`, `mosaic_flood`, `woodblock_print`,
  `oil_portrait`, `stained_glass`); and thirty designed in HTML and SVG (`library/_shared/edit-fx/web/`, one file each, how to write one in
  its README; the same browser bridge, `edit3d.py`): huge type, charts, cards and panels behind the head and under the face,
  every piece entering with overshoot, in the groups Type (`myth_marker`, `hot_take_fire`, `unpopular_acid`, `stop_doing_tape`,
  `secret_redacted`, `hook_bigtype`), List (`steps_numeral`, `checklist_notebook`, `cheat_sheet_chalk`, `toolkit_dock`,
  `do_dont_cards`, `pros_cons_split`), Data (`proof_glass`, `gauge_dial`, `poll_glass`, `milestone_chrome`, `streak_grid`,
  `top_3_podium`), Object (`launch_shipping`, `podcast_wave`, `newsletter_airmail`, `live_onair`, `bts_film`, `collab_venn`)
  and Story (`roadmap_metro`, `routine_sunpath`, `series_part_rail`, `chapter_cinema`, `coming_soon_splitflap`,
  `notes_app_phone`); 3.4 s each, laid out for a medium shot (the front layer slides under the chin in a closer one). Every word on screen is an option in `"props"` (see the catalog), e.g.
  `{"name": "giant_city", "at": 2, "seconds": 3, "where": "all", "amount": 1, "props": {"word": "EDIT"}}`.
  Ask for them in plain words ("put the city effect at 2 seconds with the word LAUNCH").
- **Shared by all themes:** the `shared` collection (`contentskills_list_themes` lists it; its categories include
  `sfx`, `signature` and `voiceover`): the piece loader, caption engine, effects and transition engines, sample clip,
  and the models (face detector, person segmenter) run on the workers.

Every animated piece follows one contract, which is what lets the Library page, the rough-draft
player and the video combiner all use the same files:

```js
export const meta = {duration: 3.2};          // seconds; live: true means it keeps moving while on screen
export const defaults = {title: '…'};          // optional: data the storyboard may override
export function mount(el, props) {             // draw into el
  return {seek(t) { /* show exactly what the piece looks like at t seconds */ }};
}
```

`seek(t)` depends only on `t` — no timers, no random numbers — so a piece can be looped, scrubbed,
or captured frame by frame and always looks the same.

**To add a piece:** it goes into one of the user's own themes, never a built-in one.
`contentskills_save_piece {slug, category, itemId, name, description, code}` writes the module (or upload a `.js` file
with `contentskills_add_theme_file {slug, kind: "piece", …}` then `contentskills_complete_theme_file`, where the
service allows custom code); a storyboard then names it `<category>/<itemId>`. Run a `stills` job and look at it.
**To add a theme:** `contentskills_create_theme {slug, extends, title, summary, manifest}` builds the user's theme on
a built-in one: it keeps every piece, effect and transition of the parent and changes the palette, type and frame
(`contentskills_update_theme` replaces its settings as a whole; fonts are added with `contentskills_add_theme_file
{kind: "font"}`). Build on a theme whose `recolorable` is true when the user's colours should reach the theme's own
pieces. The `building-a-theme` playbook (`contentskills_get_skill`) is the open-source `BUILDING-A-THEME.md`.
A custom theme may also hold a kit and caption styles of its own (`contentskills_save_theme_kit {slug, kind: "kit" | "captions", code}`),
Lottie animations (`contentskills_save_lottie`, named `lottie/<itemId>`) and painted art (`contentskills_add_theme_file
{kind: "art"}`, served at `art/<fileName>` in the theme).
Not available in the hosted service: a theme built from nothing, or changes to a built-in theme; a custom theme
holds no Python (effects, mesh transitions, transition palettes) and no caption styles of its own (it uses its
parent's). Both run on the machine that makes the video, so they work when ContentSkills runs on the user's own computer.

**UI kits** (themes named `ui/<name>`) draw a real app's screens rather than a style, and any video can use them on top
of its base theme. `ui/claude` is the Claude mobile app (Code tab, dark): its drawing kit has the colours, Inter
Tight, top bar with the Chat | Code toggle, iOS keyboard with key pop-ups, icons, the spark, and its
`overlays` category holds the screens: `composer`, `chat`, `stamp`, `greeting`, `endcard` (see
`contentskills_list_library_items {slug: "ui/claude", category: "overlays"}`). Use one with
`{"piece": "overlays/composer", "theme": "ui/claude", "props": {...}}`. `ui/chatgpt` is the ChatGPT mobile app (light):
its kit has its colours, the phone screen, the top bar with the Chat | Work toggle, the reply bar, the iOS keyboard and the
icons, and `overlays` holds `composer` (a picture attached, a message or slash command typed) and `chat` (your message,
then a picture being made or an answer streaming in). Its `accent` prop is the app's accent colour.
