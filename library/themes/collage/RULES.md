# Collage rules

Hand-made magazine collage on a stepped 12 fps clock. Everything is code-drawn SVG (pieces) or Python (picture effects); no downloaded art.

Source of truth: `theme.json` (the `colors` and `fonts` sections) (colours and fonts as roles). `kit.js` reads it (`C`, `F`); python effects read it too. Never write a hex or a font name in a piece: use `C.<role>` / `F.<role>`.
Roles: paper (cream), stone (sand), clay (kraft), card (white cards), ink, crimson (tomato), sun, sky, pink, wine (deep tomato). Never green. One loud accent per beat; the rest stays cream, kraft and ink.

## Look
- Letters are ransom-note scraps (one tile per letter, different paper and font), torn edges with white fibre rims, soft paper shadows, tape strips, hand-drawn circles, arrows and underlines. No halftone dots.
- Everything that appears overshoots (elastic spring) and lands in 0.3 s or less: it slides, whips or falls in, never a plain fade. Exits are a fall, not a fade. Jitter and boil on the 12 fps stepped clock.
- No text on a presenter's face: overlays sit in the band y 232-600 or under the chin (y ~1490); anything bigger is a cutaway (`"cutaway": true`, it hides the speaker).

## Which piece for which beat
One piece per beat, the one that shows the idea with the sound off. Not every beat needs one: keep breathers. Never copy an earlier video's choices: each video gets the pieces its own script calls for.
- A key word: `collage-keyword` (a heading in the top band) or `collage-burst`. A correction: `collage-strike` (the old word struck out, the new one slammed in).
- A number: `collage-big-number`, `collage-percent`, `collage-counter`, `collage-meter`. A comparison: `collage-versus`, `collage-bars`, `collage-ranking`.
- Steps or a list: `collage-checklist`, `collage-steps`, `collage-timeline`. Something said: `collage-bubble`, `collage-thought`, `collage-quote`.
- The speaker's name: `collage-lower` (a strip under the chin). A full-frame moment: `collage-title`, `collage-stack`, `collage-media` (cutaways).

The catalogs say what every piece draws and the props it takes (`text/catalog.json`, `effects/catalog.json`; in the service, `contentskills_list_library_items`).

## In a storyboard
- `"theme": "collage"`, `"captions": "column"`, `"captionPlacement": "fixed"`, `"autoSounds": false`, and a soft `pop` on each landing (gain -24).
- A piece lands ON the spoken word: its `start` is that word's start time, never before or after. Its `life` prop is the overlay's length, so it falls away on time.
- Picture effects take props and are drawn when the video is made, not in the live picture. `collage_text_behind` puts a ransom-note title behind the speaker (`{"text": "POST|DAILY", "times": [0.2, 0.6], "y": 0.37}`) and needs the person matte. One effect where it earns its place, not one per beat.

## Building a piece
Pieces are in `text/pieces` (`collage-*`), built with the helpers in `_collage.js` (`frame`, `planWord`, `makeWord`, `fall`, `tapeStrip`, `handCircle`, `handArrow`) and `_fx.js` (`spring`, `put`, `strip`); picture effects are in `effects/theme_effects.py`.

The method (cut, visual plan, review, approval, quality check) is the same for every theme: the playbooks `make-video` and `video-rules`.
