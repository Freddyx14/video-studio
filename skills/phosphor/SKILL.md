---
name: phosphor
description: Use when someone wants a video in the PHOSPHOR (night terminal / HUD) look ("make it in phosphor", near-black, one acid-lime accent, mono readouts, outline line art, typed headline with a block cursor, flicker-in, CRT exits), faceless from a script or on talking-head footage. Covers the prompt-to-video workflow with the hosted ContentSkills tools, the theme `phosphor`, its title cards, overlays, captions, effects and transitions, placement around a presenter and the look rules.
---

# phosphor: the night terminal look (theme `phosphor`)
A near-black ground with a dot grid and faint scanlines, ONE acid-lime accent, mono readouts, thin outline frames with corner ticks, and type that is typed or flickers on. Everything is code-drawn (SVG pieces, Python picture effects, GLSL transitions); no downloaded art.

## Make a video in this look
Read the playbooks `make-video` and `video-rules` first (`contentskills_get_skill`): they hold the method (visual plan, pacing, variety, safe zone). This skill only adds what is particular to phosphor. Every `kind` below is `contentskills_start_job` `{"name", "kind", …}` followed by `contentskills_get_job` until it finishes.
1. Read the theme: `contentskills_get_theme` `{"slug": "phosphor"}` (rules, colour and font roles, categories) and the pieces with `contentskills_list_library_items` `{"slug": "phosphor", "category": "text"}` (then `overlays`, `captions`, `effects`, `transitions`). A storyboard may only name items that exist there or in `shared`.
2. Write the visual plan: one beat per idea, and for each the phosphor object that shows it with the sound off (a boot screen for the hook, a task runner for steps, a ring gauge for a number, two channels for a choice, a launch sequence for a countdown).
3. Save the storyboard with `"theme": "phosphor"` (`contentskills_create_project`, or `contentskills_save_storyboard` with `expectedRevision` from `contentskills_get_project`). Fix every problem the save reports and save again.
4. `{"kind": "stills"}` (or `"sketch"`) and look at every picture: nothing on the speaker's face, nothing above y 220 or below y 1470, nothing right of x 945 below y 1160. Send the `reviewUrl` the save returned and stop. Only the user approves, on the project page; there is no tool for it.
5. After approval: `{"kind": "make"}` (unless their "Approve and make the video" button already started it), then the `quality-check` playbook. Fix every FAIL in the storyboard and make again. For notes: `contentskills_list_notes` `{"name", "status": "open"}`, change, answer each with `contentskills_update_note`.

## Source of truth
Colours and fonts live in the theme's settings only, as roles: paper #0B0D10 (ground), stone and card #12161B (panels), ink #F2F5EE (type), umber #9AA7B2 (dim type), crimson #C6FF3D (the one accent, acid lime), wine #8FCC1B (darker lime), rule #3A4652 (hairlines). Fonts: head, sans and grot "Archivo", mono "DM Mono", italic "Instrument Serif Italic", serif "Bodoni Moda". Pieces use `C.<role>` / `F.<role>`, never a hex or a font name. The built-in theme cannot be edited from here; for the user's own colours, make their theme on top: `contentskills_create_theme` `{"slug", "extends": "phosphor", "title", "manifest"}`.

## Look (the rules)
- Near-black ground, ONE acid-lime accent. The accent marks one thing per beat; everything else is off-white type or grey line.
- Mono readouts, bracket tags (`[ READY ]`), outline line art (2-4 px), thin frames with corner ticks, a 2 px radius. No soft shadows; glow only on the one hero element.
- Motion: no springs. Stroke-draw reveals, typing with a block cursor, flicker-in, scan sweeps, counters that tick, bars that fill. Exits collapse like a CRT or cut.
- Picture pieces draw their own signal art when no image is given; never leave a flat empty panel.
- No invented facts: numbers come from the script; anything else is a round, clearly illustrative figure. Names and handles are placeholders (`@yourname`).

## Pieces
- Title cards (category `text`, full-frame, `"cutaway": true`): headline-slam (boot screen), split-stack (input / output), marquee-wall (memory dump), statement (editor window), big-number (ring gauge), quote-card (incoming message), agenda (task runner), versus (two channels), chapter (level load), countdown (launch sequence), end-card (session end).
- Overlays over footage (category `text`): keyword-slam (target lock), highlight-swipe (text selection), lower-third (ID readout), side-text, marquee-band (data ticker), corner-labels (viewfinder HUD), pip-frame (monitor frame), sticker (radar badge).
- More overlays (category `overlays`, 34): type (headline, big-word, pull-quote, type-takeover, cover-field), data (figure, stat-row, progress-rule, swatches), lists (strike-list, index-list), pictures (contact-sheet, storyboard-strip, screen-push, reel-grid, tile-burst), interface (note-card, comment-card, follow-card, margin-note, chat-thread, phone-app), HUD (masthead, folio, tag, timecode, beacon, frame-lines, veil), grid-ground.
- Charts and 3D: categories `d3`, `three` and `lottie`.
- Captions: `column` (command line, lime on the spoken word), `column-paper`, `column-wine`, `rise` (typed on), `one-word` (decoded), `underline`, `small-caps`. Each one stays inside the app safe zone (most sit 18% from the bottom, above the app's buttons); keep `"captionPlacement": "fixed"`.
- Transitions: reticle lock, signal tear, feed scroll, cell dissolve, terminal wipe, scanline sweep, segment meter, radar sweep, datamosh blocks, CRT power cycle, phosphor burn. Effects: terminal grade, night vision, sensor noise, scanline sweep and the shared lighting effects.

## Placing them on a presenter (1080x1920)
- The speaker's face is about x 200-880, y 620-1400. Small overlays live in the band y 232-600 above the head or under the chin around y 1490; anything bigger is a title card (`"cutaway": true`, it hides the speaker).
- A keyword lands on the SPOKEN word: start it at the word's start time (`contentskills_get_words`), never before or after.
- Faceless (no footage): a run of title cards and overlays on the night ground carries the whole video; vary the card every beat and keep a breather now and then.

## A piece of your own
Write it into the user's own theme that extends `phosphor` with `contentskills_save_piece` `{"slug", "category": "text", "itemId", "name", "description", "code"}` and set the storyboard's `"theme"` to that theme. The contract is `export const meta, defaults, mount(el, props) -> {seek(t)}`, pure in `t` (no timers, no `Math.random`, no `Date.now`); read the skill `building-a-theme` for what a piece may import.
