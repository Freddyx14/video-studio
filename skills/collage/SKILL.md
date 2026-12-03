---
name: collage
description: Use when someone wants their video edited in the COLLAGE look ("edit my video in collage style", ransom-note letters, torn paper, tape, hand-drawn arrows, snappy overshoot, cream/kraft/ink with tomato, sun, sky and pink), on talking-head footage or a reel. Covers the full prompt-to-video workflow, the theme `collage`, its 44 collage pieces and 5 picture effects (incl. text behind the head), placement around a presenter and the look rules.
---

# collage: the collage look (theme `collage`, library/themes/collage)
Hand-made magazine collage on a stepped 12 fps clock. Everything is code-drawn SVG (pieces) or Python (picture effects); no downloaded art.

## "Edit my video in collage style" (the whole job from one prompt)
1. Project: `projects/<name>/`. Cut the raw take first: `npm run cut <name> <raw video> -- --list`, add `--drop` for false starts, run it, then `npm run footage <name> projects/<name>/edit/clean.mp4 projects/<name>/edit/words.json` (finds the face, writes a starter storyboard). See the main skill for the cut rules.
2. Read `edit/words.json`. Split the speech into beats (a phrase each; the hook, each point or list item, any turn, the ask). Pick for each beat one collage piece that shows the idea (heading word, strike-and-replace, number, versus, bubble, checklist, lower third...). Not every beat needs one: keep breathers.
3. Copy `template/build-storyboard.py` into the project, fill PLAN with `kw()`/`ov()` calls whose `start` is the word start time, run it. Set `"theme": "collage"`, `captions: column`, `captionPlacement: fixed` (the template does). Add one picture effect where it earns its place (e.g. `collage_text_behind` on the hook word; it renders in `make`, not live).
4. `npm run check <name>`, then `npm run sketch <name>` and look: nothing on the speaker's face, nothing in the top 220 px or bottom 450 px safe zones. Send `http://localhost:4600/pipeline/storyboard/?project=<name>` and stop for approval. Watch for the user's marks with `npm run watch <name>`.
5. After approval: `npm run approve <name>`, then `npm run make <name>` (or `render-gpu.bat <name>` on an NVIDIA GPU). Fix every quality-check FAIL in the storyboard and make again; open `out/qa.png`.
Never copy an earlier video's choices: each video gets visuals that match what that script says (dashboard pieces show the style only).

## Source of truth
Colours and fonts live in ONE file, `library/themes/collage/theme.json` (roles incl. paper, stone, clay, card, ink, crimson, sun, sky, pink), like the modern and editorial themes. `kit.js` reads it, the python effects read it too. Pieces and effects use `C.<role>`, never a hex. Rules: `library/themes/collage/RULES.md`.

## Look (owner rules, all of them)
- Colours (tokens in `kit.js` `C`): cream #F3EADA ground, sand, kraft #C8A878, white #FFFDF8 cards, ink #2B2118, and the accents tomato #F2452D, sun #F6C23E, sky #3B6BF5, pink #FF9DB8. **Never green** (the owner hates it). One loud accent per beat; the rest stays cream/kraft/ink.
- Letters: ransom-note scraps, each letter on its own torn tile in a different paper and font (Anton, Montserrat, Instrument Serif italic, Inter, Barlow). Torn edges with white fibre rims, soft paper shadows, strips of translucent tape, hand-drawn circles/arrows/underlines.
- Motion: every element OVERSHOOTS (elastic spring, e = exp(-5.5u) cos(3.3 pi u)) and lands in <= 0.3 s; slides, whips and falls, never a plain fade. Jitter and boil on the 12 fps clock (`frame()` steps), exits are a fall (`fall()`), not a fade.
- No halftone dots (removed). No text on the presenter's face.

## Pieces (text/pieces, all in `text/catalog.json`; helpers `_collage.js`, `_fx.js`)
- Headings and titles: collage-keyword (heading, top band), collage-title (cutaway), collage-stack (cutaway), collage-strike (word struck out, replaced), collage-burst, collage-wipe.
- Captions and lower third: collage-caption (word by word), collage-lower (strip under the speaker's chin, default name 'Your Name', y 1490).
- Callouts: sticker-label, arrow-note, circle-note, underline, bubble, thought, price-tag, flag-banner, pointer.
- Numbers and data: big-number, percent, meter, counter, bars, ranking, timeline, versus, quote, checklist, steps.
- Social: comment, follow, notifications, chat, phone, heart-burst, stars, polaroids, media (placeholder frame, cutaway).
- Decor: tape-frame, corner-scraps, torn-divider, marquee, ticker, confetti, scribble, doodles, bullets.
- Picture effects (effects/theme_effects.py, `takes_props`, rendered by `make`, not live): collage_cutout, collage_stopmotion, collage_scraps, collage_rip_reveal, **collage_text_behind** (ransom-note title BEHIND the speaker: `{"text": "POST|DAILY", "times": [0.2, 0.6], "y": 0.37}`; needs the person matte).
- Contract for a new piece: `export const meta, defaults, mount(el, props) -> {seek(t)}`, pure in t; build with `_fx.js` (`spring`, `put`, `strip`, `planWord`/`makeWord` with `len`, `tapeStrip`, `handCircle`, `handArrow`, `fall`); add it to `text/catalog.json` or `npm run check` fails ("not in the storyboard theme").

## Placing them on a presenter (1080x1920)
- The speaker's face is about x 200-880, y 620-1400. Overlays live in the clear band y 232-600 above the speaker's head, or under the chin about y 1490. Anything bigger is a CUTAWAY (`"cutaway": true`, it hides the speaker).
- Storyboard: `"theme": "collage"`, `"captions": "column"`, `"captionPlacement": "fixed"`, `"autoSounds": false`, a soft `pop` on landings (gain -24). A keyword lands on the SPOKEN word: trigger at the word start (words.json), never before or after.
- Build the storyboard from a generator (a small generator script per project): one overlay per beat, zooms on turns, `life` = overlay length so it falls away on time.

## Preview, check, render
- One piece: `http://localhost:4600/library/_shared/stage.html?theme=collage&piece=text/collage-keyword&t=1&props={...}&clear=1`. Dashboard: `/dashboard/?theme=collage`.
- Storyboard first, owner approval, then `npm run make`. Never render full videos just to judge an effect (stills or short stage clips).
- GPU render: `render-gpu.bat <project>` in the repo root (sets FV_GPU=1: Chrome on D3D11, ffmpeg NVENC) and copies the cut into Renders.
- Windows notes: the drawtext path escaping is fixed in `_shared/signature.py`; if a render dies with EBUSY/EPERM on chrome temp folders, kill chrome, delete `out/.make.lock`, rerun (the cache resumes).
