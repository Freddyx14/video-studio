# Phosphor rules

A night terminal: a near-black ground with a dot grid and faint scanlines, ONE acid-lime accent, mono readouts, and type that is typed or flickers on, faceless from a script or on talking-head footage. Everything is code-drawn (SVG pieces, Python picture effects, GLSL transitions); no downloaded art.

Source of truth: `theme.json`. `kit.js`, captions, Lottie and python effects read it. Never write a hex or a font name in a piece: use `C.<role>` / `F.<role>`.
Colour roles: paper, stone, fog, ink, umber, mute, wine, crimson, blush, clay, rule, maroon, card, night, night2.
Font roles: head = "Archivo", italic = "Instrument Serif Italic", serif = "Bodoni Moda", sans = "Archivo", grot = "Archivo", mono = "DM Mono".

## Look
- Near-black ground, one acid-lime accent. The accent marks one thing per beat; everything else is paper-white type or grey line.
- Mono readouts, bracket tags (`[ READY ]`), outline line art (2-4 px), thin frames with corner ticks, a 2 px radius. No soft shadows; glow only on the one hero element.
- Motion: no springs. Stroke-draw reveals, typing with a block cursor, flicker-in, scan sweeps, counters that tick, bars that fill. Exits collapse like a CRT, or cut.
- Picture pieces draw their own signal art when no image is given; keep that, never leave a flat panel.
- Safe zone: nothing above y 220 or below y 1470, right edge 945 below y 1160 (`library/_shared/safe-zone.json`). Every caption style stays inside it, at its widest and through its entrance.
- Sample data is labelled illustrative. No invented facts: numbers come from the script, anything else is a round, clearly illustrative figure, and names and handles are placeholders (`@yourname`).

## Which object for which idea
One beat per idea, and for each the phosphor object that shows it with the sound off. The title cards (category `text`, full-frame: `"cutaway": true`):
- The hook or a headline: `headline-slam` (a program boots and types it). The one sentence that matters: `statement` (typed into an editor). Something said: `quote-card` (a voice waveform and the typed quote).
- A number: `big-number` (a dial fills while the figure counts up). A choice: `versus` (two scope channels). Before and after: `split-stack` (an input pane and an output pane).
- Steps: `agenda` (a file tree of processes that each turn OK). A countdown: `countdown` (a segmented dial drains). A new part: `chapter` (a wireframe numeral in a reticle). Many things at once: `marquee-wall` (a wall of hex cells). The ask: `end-card` (a prompt types the follow command).

Over footage (category `text`): `keyword-slam` (brackets lock onto a word), `highlight-swipe` (a cursor selects the words), `lower-third` (a record panel), `side-text`, `marquee-band` (a data band), `corner-labels` (a viewfinder), `pip-frame` (a monitor frame), `sticker` (a radar disc). More in `overlays`; charts and 3D in `d3`, `three` and `lottie`. Each category's catalog says what a piece draws and the props it takes.

## In a storyboard
- On a presenter, overlays never cover the face: small ones sit above the head or under the chin; anything bigger is a title card and hides the speaker. A keyword lands ON the spoken word: start it at that word's start time, never before or after.
- Faceless (no footage): a run of title cards and overlays on the night ground carries the whole video. Vary the card every beat and keep a breather now and then.
- Captions: `column` is the default and reads on any footage; keep `"captionPlacement": "fixed"`. The captions catalog says when each of the other six fits.

The method (visual plan, review, approval, quality check) is the same for every theme: the playbooks `make-video` and `video-rules`.
