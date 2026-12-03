# Editorial: the laws of the style

Owner's rules (set 2026-11-24, from the 23-11 baseline). They win over a piece's catalog text or a project's comments. Colours and fonts stay in `theme.json` only (roles, never hexes).

## Look
1. **Merlot and its shades, with cream.** The palette is merlot (`deep`, `wine`, `umber`, `ink`) and its tints (`rose`,
   `muted`, `line`) with cream (`surface`/`paper`) for type and light surfaces. Gold (`accent`) stays rare: one hero word at a time.
2. **Rounded corners everywhere.** Panels, cards, chips, bars, boxes, icons, buttons: a radius on every shape, no square edges.
3. **Polished, eye-candy elements.** Every graphic is designed, not placed: layered depth (soft shadow, glow, gradient),
   considered spacing and type scale, details that reward a second look. If it looks like a default box, redo it.
4. **Visuals match what is being said.** A graphic shows the idea of the line on screen, on the words (a manga for "manga",
   a timeline for "timeline"). No decoration, no generic filler. If it does not make the line land faster, cut it.

## Placement
5. **Captions never sit on a graphic and never move.** `"captionPlacement": "fixed"`, ONE spot for the whole video (never auto placement,
   never jumping between locations); design every graphic around that spot so none ever needs it. Hide the caption (`captionTrack` `hide`)
   only under a full-frame cutaway that truly needs it, never move it. For the `box` style the spot is `{"start": 0, "end": <clip end>, "dy": 222}`:
   the box (bottom:28% by default, y ~1382) then sits at y 1556-1653 centred on x 540: under the speaker's chin, bottom <= 1660. Verify on the made video
   with `out/layout.json`: every frame's `caption.rect` must have the same top/bottom and x centre.
6. **No graphics on the speaker's face.** Panels go above the speaker's head or below the speaker's chin; the quality check fails text on the face.
7. **Full-screen merlot background when a graphic is too big.** When a visual needs space, take over the frame with a
   merlot gradient background (deep to wine, soft light pool) and build the visual there; the speaker's face may leave the frame for
   that scene, then comes back. Small ideas stay in the top slot above the speaker's head.

## Motion
8. **Continuous motion between scenes and elements.** One thing flows into the next: an element grows, morphs or slides
   into the following one, the background gradient drifts and carries across cuts. No hard pop-on/pop-off between
   neighbours unless a hard cut is the point (a punch on a jump cut). Eased, bell-curve motion, nothing that sits flat.

## Building the visuals
9. **Dashboard elements are inspiration only.** The pieces in the dashboard show the direction of the style (shapes, colour,
   motion). They are not a menu. Each beat of a video gets a visual built custom for what is said in that beat, drawn with
   `kit.js`; reuse a library piece only if it already fits that beat exactly, never to fill a slot.

## Still holding (from the theme)
Safe zone (x 35-1045, y 220-1470, buttons column right of x 945 below y 1160), text readable at phone size, no invented
numbers, `seek(t)` depends only on `t`, and pieces draw with `kit.js`.

## The dense build (th4-merlot-dense-2026-11-24): how to make a video this dense and still readable
The theme has no auto-director: design each video from its words. The `d-*` overlay pieces (`overlays/pieces/d-*.js`, shared shell and primitives in `_dense.js`)
are a worked example of rules 3-9, not a menu: reuse their SHELL and PRIMITIVES (`scene`, `glass`, `ring`, `burst`, `twinkle`, `draw`, `xf`), draw new scenes for new words.
- **Density target:** something new lands every ~0.4-0.7 s: a typed character, a pop, a line drawing, a counter, a sparkle, a ring. Layer it: background
  (gradient pools, hairline grid and a light beam, all on the ABSOLUTE clock `props.drift` so neighbours share one background), foreground cards, small accents.
  Key idea first (title chip, prompt, keyword), detail around it. No floating circles / bokeh / big ring outlines in the background: the owner found them annoying.
- **Per item, two overlays of one piece (`props.mode`):** a `chip` overlay (non-cutaway, the numbered chip in the top slot, the speaker's face visible) then a `scene` overlay
  (`"cutaway": true`, `"region": {x 0, y 0, width 1080, height 1920}`, `"offset"` = seconds into the item so the scene starts fully open). Without the explicit full-frame
  `region` a cutaway is drawn small in the 1000x1000 visual area. A cutaway covers the footage, so a morph from chip to full screen in ONE overlay is not possible:
  put a `defocus` / `zoom_blur` transition on each scene start and end.
- **Space map (1080x1920):** top slot y 245-520 for cards above the speaker's head (the speaker's face box includes hair and starts near y 570; enter and leave from ABOVE, never from below
  across the speaker's face); full-screen scenes work y 470-1500; the caption lives at y 1556-1653; text below y 1470 fails `text-safe-zone`; bottom of the scene background is darkened
  (`deep`) so the caption box and its cream words stay readable.
- **Clip-embedded asks:** if the clip carries a burned-in ask (this one: "Follow me / comment WIZARD" from ~41 s, covering the top slot y 255-675), do not draw there or
  repeat it: put small pills in the side margins (x 37-187 and 893-1043, y 760-1140, above the app buttons column) with horizontal text.
- **Piece pitfalls found:** a child placed in ABSOLUTE coordinates inside a group that has its own transform is offset twice (the "1 PAGE" badge ended off screen); use
  coordinates relative to the group. Text must be >= ~28 px tall in the made frame or `text-size` warns (labels at 19-25 px warn). The `fade` filter in ffmpeg needs `d=0.3`, not `d=.3`.
- **Look at it:** `npm run frames <project> <t...> -- --sheet` after every change; the quality check (`out/qa.png`) also lists text-on-face, safe-zone and caption checks.
  The remaining WARN (`text-contrast` of the caption's muted upcoming words, 3.5:1) belongs to the `box` caption style, not to a graphic.

## Known gaps in the library against these laws (fix together)
- Several older pieces are square-edged or flat (check each piece's corners and depth before reusing).
- The 23-11 baseline (`th4-merlot-baseline-2026-11-24`) breaks rules 5, 6 and 8 (text on the speaker's face at 1.5 s and 34.0 s, hard swaps between steps).
- The chip -> full-screen morph is two overlays plus a transition (see the dense build); a true single-object morph needs the compositor to let a cutaway be partial.

## Magazine type (law 10, owner comment 2026-11-25)
10. **Lean on big type, like a magazine cover.** The words are the picture: giant serif words (cream, `F.head`) stacked and stepped like a cover line,
    ONE italic gold or rose payoff word per scene, mono folios (`NO. 05 · THE CREATOR ISSUE`, `DAY 01 → DAY 07`) with hairline rules that draw, and a small
    drawn graphic beside or under the type, never instead of it. Compose each scene: a big word on the left with a smaller stack on the right, a word stepped
    to the right of the one above it, rules and folios framing the block, generous margins (72 px). Top-slot scenes set the type straight on the footage over
    a soft deep scrim (no card); full-screen scenes set it on the merlot field. Words rise out from behind a mask line, rules draw, nothing pops.
    A reference image (a magazine cover with a giant word behind the head) sets the direction only; build the layout from the video's own words.
11. **One ground, and the eye is led (owner comment 2026-11-25).** (a) Type is always cream on merlot, never on the bright wall: top-slot beats sit on ONE persistent
    ground that runs the whole video (a band, a panel or the full-screen field, all drawn from the same gradient, pools and grid on the absolute clock), so the ground is identical across a cut. A background the next beat reuses is never faded out and
    shown again. (b) Nothing appears at a random place: each beat hands the eye to the next (a gold comet, a camera pan, a drawn road) and the next beat's first element starts exactly where that lands. (c) Gold is for the ONE accent word and the comet; secondary type is cream or rose at >= 4.5:1 on the ground. No transitions that blur or fade the picture between beats.

## Merlot specifics of the first-pass design rules
The general rules (one object per beat, one composition system, continuity and eye-lead, pace budget, readability, measured boxes, planned sounds, neutral names, look before you send) are in `.claude/skills/faceless-videos/SKILL.md`, section "3b. Design it right the first time". They apply here in full. What merlot adds:
- **Ground:** merlot gradient (`deep`, `wine`, `ink`) with drifting pools and a hairline grid on the absolute clock; cream (`surface`) type and light objects, `accent` gold for the one hero word, `alert` only for negation.
- **Type (law 10):** giant `F.head` serif words, one italic payoff word, mono folios; in a cutaway they roll through one headline slot (baseline ~700, size up to ~240).
- **Space:** top slot objects y 245-520 (opaque cream or ink, no scrim, no band); cutaway content y 470-1470; the caption stays at y 1556-1653 (dy 222).
- **Morph:** a rounded rect interpolating width, height, radius and colour is the usual way one object becomes the next (`mixS` / `mixHex` in `overlays/pieces/ph-after.js`).
- **Worked examples** of these rules, not a menu: `overlays/pieces/ph-*.js`.

## Typography polish

- **Foil, not flat.** The one accent word on a gold-accent ground is set in `foil(st)` (a metallic gradient accent, glow, accent, clay). `line()` does this on its own; never fill type with a flat second colour.
- **Eyebrow over every headline.** Small tracked capitals with a short rule and a diamond before them (`eyebrow`). Not a bare label.
- **Ornament, not a bare rule.** A divider under a headline or quote is a hairline, a diamond, a hairline (`ornament`), drawn from the middle out, 220 px wide.
- **Scale contrast.** A headline is at least five times the size of its eyebrow and note; the note is never larger than 28 px.
- **One italic per page.** Italic is reserved for the single payoff word; quotation marks and numerals may be foil but never italic.
- **Everything arrives in order.** Eyebrow, then headline lines, then ornament, then the note, each 0.1 to 0.2 s apart.

## Drawing in the editorial hand

- **Printed illustration, not glossy art.** One 3 px cream outline weight everywhere, flat fills offset 4 to 6 px from the line (misregistration), 45 degree hairline hatching for shade. No gradients, glows or lift shadows on drawn objects.
- **One gold spot** on the single focal part; everything else cream, stone, wine or ink.
- **Annotated like a figure.** A mono `Fig. n` label, an italic one-line caption and a hairline leader from a dot on the object to a small part label; each arrives at least 0.3 s after the one before.
- **Marks are an editor's pen.** Arrows, underlines, circles and braces are single flat colour, tapered, slightly imperfect; sparkles are flat stars with hairline rays.
- **The library first.** `draw-obj-*`, `draw-biz-*`, `draw-tool-*`, `draw-mark-*` in `overlays/`; see `drawings-gallery.html`. Typography options are in `type-gallery.html`.

## Faceless story videos (shot videos built from a script)

- **One ground, one clock.** Every shot mounts the same ground (`overlays/story-ground.js`: running head, one headline slot with a gold italic word per shot, a gold comet that leads the eye to the drawing). Each shot's figure set is registered there (`brief`, `ask`, `automate`, `draft`, `style`); a new script adds one set, never a second ground.
- **Carry objects across cuts.** An object that continues (a card, a bubble, a vase) is redrawn settled in the next shot's first frame, so nothing re-enters; a beat under about 1 s does not get its own object.
- **The first frame is never empty.** Shot 1 shows its object or headline from frame 0 (a blank frame fails the first-frame check); start the first drawing already built.
- **No person in the picture.** Faceless videos draw objects only. A footage video keeps graphics off the speaker's face (use `faces.json` bounds, `props.locate`); an effect that has to cover the face goes on a full-frame stage or a b-roll window, never over the speaker.
- **Captions** are the `box` style, fixed (caption bottom y 1653); the muted upcoming words are 3.5:1 on it, so keep every graphic clear of the caption band.
- **Neutral copy.** Defaults, handles and figures in pieces are generic placeholders (`@yourhandle`, round numbers), never a real person's name, handle or numbers.

## Hyper preset (owner request 2026-11-26): the fast merlot
A separate preset the user asks for by name ("hyper"); the calm laws above stay the default. It keeps the look (laws 1-4, 6, 7, 9-11: merlot, rounded, cream type, one gold word, drawings that match the line) and
changes the pace and the camera. Where it conflicts, hyper wins for a hyper video: **law 8 is relaxed** (hard cuts are fine because every shot shows the same world, so a cut is invisible).
Worked example: `projects/faceless-merlot-one-task-v4/` (piece `overlays/track-world`). The general logic is in the skill, sections 3c-3e; this is how it looks in merlot.
- **One world, one container.** The script's ideas sit at stations on ONE closed production track (a rounded belt), in the order they are spoken, drawn as a pure function of the absolute story time
  (`props.base + t`; `props.wt` = word start times). Every shot mounts the same world with its own `base`. The last view shows the container's shape as the meaning (the loop is a loop).
- **3-5 things at a time, no spam.** One hero + supporting objects, each landing on its spoken word and staying; old ones go quiet. No filler marks or confetti. Every drawing must make sense with the
  sound off and show exactly what is said (five requests, five identical answers, one task, a check gantry with a magnifier, one fix, the next task queued, small steps vs a crossed-out pile of redone work, the finish, the loop).
- **The camera is the transition:** whip pan to each station (blur along its direction), punch-in on the stressed word, roll through a corner, final pull-back; parallax layers (hairline grid 0.35, track 1, crop marks 1.35).
  Never only slide-in/slide-out, no fades or swaps, never the same move twice running; entrances finish before the camera leaves.
- **Numbers (v4):** voice 1.3x (one ElevenLabs take, atempo), 26 shots (median 0.48 s), 12.7 s, a new thing about every spoken word, 14 camera kicks. Voice only: `"autoSounds": false`, no sound effects, no comet/ball.
- **Watch in QA:** labels that pass under the top bar during a whip (keep station labels inside y >= 220 at rest), caption contrast over the moving track (>= 4.5:1), true peak.
- **Rejected earlier (do not repeat):** per-shot scenes that swap, headline-slam grounds with ticker bands, scenes that slide in from the right and out to the left, a stack of chips/stamps/bursts on every beat.
