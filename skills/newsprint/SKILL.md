---
name: newsprint
description: Use when someone wants a video in the NEWSPRINT (paper) look ("make it in newsprint", warm paper, one signal red, mono header strip, grotesk headline with a red italic-serif key word, springy cards, rubber stamps, red marker circles), faceless from a script or on talking-head footage. Covers the prompt-to-video workflow with the hosted ContentSkills tools, the theme `newsprint`, its title cards, overlays, captions, effects and transitions, placement around a presenter and the look rules.
---

# newsprint: the paper look (theme `newsprint`)
Warm paper with grain, near-black ink and ONE signal red. Mono header strips, a grotesk headline whose key word turns red italic serif, white cards with a soft shadow, rubber stamps, red marker circles, and objects that spring in with an overshoot. Everything is code-drawn (SVG pieces, Python picture effects, GLSL transitions); no downloaded art.

## Make a video in this look
Read the playbooks `make-video` and `video-rules` first (`contentskills_get_skill`): they hold the method (visual plan, pacing, variety, safe zone). This skill only adds what is particular to newsprint. Every `kind` below is `contentskills_start_job` `{"name", "kind", …}` followed by `contentskills_get_job` until it finishes.
1. Read the theme: `contentskills_get_theme` `{"slug": "newsprint"}` (rules, colour and font roles, categories) and the pieces with `contentskills_list_library_items` `{"slug": "newsprint", "category": "text"}` (then `overlays`, `captions`, `effects`, `transitions`). A storyboard may only name items that exist there or in `shared`.
2. Write the visual plan: one beat per idea, and for each the newsprint object that shows it with the sound off (a notification for "your feed", a tear-off calendar for "every day", a receipt for a number, a poll for a choice, a checklist for steps).
3. Save the storyboard with `"theme": "newsprint"` (`contentskills_create_project`, or `contentskills_save_storyboard` with `expectedRevision` from `contentskills_get_project`). Fix every problem the save reports and save again.
4. `{"kind": "stills"}` (or `"sketch"`) and look at every picture: nothing on the speaker's face, nothing above y 220 or below y 1470, nothing right of x 945 below y 1160. Send the `reviewUrl` the save returned and stop. Only the user approves, on the project page; there is no tool for it.
5. After approval: `{"kind": "make"}` (unless their "Approve and make the video" button already started it), then the `quality-check` playbook. Fix every FAIL in the storyboard and make again. For notes: `contentskills_list_notes` `{"name", "status": "open"}`, change, answer each with `contentskills_update_note`.

## Source of truth
Colours and fonts live in the theme's settings only, as roles: paper #EFEDE8 (ground), ink #16110F, crimson #E3262E (the one accent), wine #B01A22, blush #F4B9B4, card #FFFFFF, night #0E0E10. Fonts: head "Instrument Serif", italic "Instrument Serif Italic", serif "Bodoni Moda", sans and grot "Hanken Grotesk", mono "DM Mono". Pieces use `C.<role>` / `F.<role>`, never a hex or a font name. The built-in theme cannot be edited from here; for the user's own colours, make their theme on top: `contentskills_create_theme` `{"slug", "extends": "newsprint", "title", "manifest"}`.

## Look (the rules)
- Warm paper ground with grain; ink for type; ONE signal red per beat (the key word, a stamp, a circle). Blush and wine only as quiet tints of that red, never a second hue.
- Headline: grotesk, built word by word, the key word in red italic serif. A small mono header strip (`// today` left, a red live label right) frames title cards.
- Objects are white cards with a soft shadow and a 28 px radius: phones, notifications, receipts, calendars, tickets, sticky notes, polls. Red rubber stamps slam in at a slight angle; red marker circles and underlines mark the one thing that matters.
- Motion: every entrance overshoots (a damped spring) and lands in about 0.3-0.45 s. Things slide, toss and drop; nothing fades in flat. Lists overflow rather than empty; one focal object at a time.
- No invented facts: numbers come from the script; anything else is a round, clearly illustrative figure. Names and handles are placeholders (`@yourname`).

## Pieces
- Title cards (category `text`, full-frame, `"cutaway": true`): headline-slam (front alert), split-stack (flip switch), marquee-wall (tag wall), statement (post card), big-number (receipt), quote-card (message bubble), agenda (checklist), versus (poll), chapter (index tabs), countdown (tear-off calendar), end-card (follow tap).
- Overlays over footage (category `text`): keyword-slam, highlight-swipe, lower-third, side-text, marquee-band, corner-labels, pip-frame, sticker.
- More overlays (category `overlays`, 34): type (headline, big-word, pull-quote, type-takeover, cover-field), data (figure, stat-row, progress-rule, swatches), lists (strike-list, index-list), pictures (contact-sheet, storyboard-strip, screen-push, reel-grid, tile-burst), interface (note-card, comment-card, follow-card, margin-note, chat-thread, phone-app), stickers (masthead, folio, tag, timecode, beacon, frame-lines, veil), grid-ground.
- Charts and 3D: categories `d3`, `three` and `lottie`.
- Captions: `column` (red chip on the spoken word), `column-paper`, `column-wine`, `rise`, `one-word`, `underline`, `small-caps`. Each one stays inside the app safe zone (most sit 18% from the bottom, above the app's buttons); keep `"captionPlacement": "fixed"`.
- Transitions: spring punch, card whip, card toss, halftone dissolve, red marker swipe and drop, ticket drop, dot iris, paper tear, calendar tear-off, stamp slam. Effects: press grade, ink grade, pulp grain, red ink pass and the shared lighting effects.

## Placing them on a presenter (1080x1920)
- The speaker's face is about x 200-880, y 620-1400. Small overlays live in the band y 232-600 above the head or under the chin around y 1490; anything bigger is a title card (`"cutaway": true`, it hides the speaker).
- A keyword lands on the SPOKEN word: start it at the word's start time (`contentskills_get_words`), never before or after.
- Faceless (no footage): a run of title cards and overlays on the paper ground carries the whole video; vary the card every beat and keep a breather now and then.

## A piece of your own
Write it into the user's own theme that extends `newsprint` with `contentskills_save_piece` `{"slug", "category": "text", "itemId", "name", "description", "code"}` and set the storyboard's `"theme"` to that theme. The contract is `export const meta, defaults, mount(el, props) -> {seek(t)}`, pure in `t` (no timers, no `Math.random`, no `Date.now`); read the skill `building-a-theme` for what a piece may import. Every entrance overshoots.
