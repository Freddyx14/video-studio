# Tech: the laws of the style

Owner's rules for the `tech` theme (from `AGENTS.md`, "Themes"; colours and fonts live only in `theme.json`, roles not hexes).

## Look
1. **Rounded corners, soft glow, eased motion.** Frosted dark cards with large radii, a glowing accent that fades in, springy ease-out with settle; nothing snaps or sits flat. Do not add flat, square or linear-motion pieces.
2. **Surfaces are a radial shade** (light centre, dark edges); lines and bars are one flat colour; no linear gradients, no decorative dots on card edges.
3. **One brand colour per image** (the accent and its tints). Never mix hues (an orange card beside a blue one) unless the owner asks.
4. **Glows and card edges are feathered** (soft blurred corners, no hard halo).
5. **Elements that form one visual unit animate as ONE unit** (`unit()` in `kit.js`): the card springs in and out and everything inside moves, fades and scales with it; never give a card's inside its own separate build, never let the shade lag the box.

## Building the visuals
6. **Dashboard pieces are inspiration, not stock.** Each beat gets a visual built custom for what is said (funnel, process, loop, layers, map), drawn with `kit.js`; reuse a library piece only if it already fits that beat exactly.

## Placement and captions (global owner rules)
7. **Captions never move:** `"captionPlacement": "fixed"`, one spot the whole video, short phrases (`maxChars` ~13 so they fit x 35-1045, bottom <= 1660); `captionTrack` `dy`/`hide` only to nudge or hide under a full-frame cutaway. Never auto placement.
8. **No graphics on the speaker's face, none on the caption.** Safe zone x 35-1045, y 220-1470 for graphics (caption may go to 1660; right edge 945 below y 1160). A full-screen cutaway needs an explicit full-frame `region`.
9. `seek(t)` depends only on `t`: no timers, no `Math.random`, no `Date.now`.

## Reel effects (`overlays/fx-*`, group "Reel effects")
Thirty-six overlay effects (noise, lineup, locked-on, orbit, ... checklist) drawn fresh in this look; they are original, not copies of any reel.
10. **Face placement is a prop, not a guess.** Pieces that sit round the head default to a face box (x 300-780, y 480-1050) that is NOT the speaker's real face. On footage always pass `box`, `track` or `locate` from `faces.json` (same data the footage tools write); if the effect has to cover the face (spotlight, dot-reveal, broll-split, reel-frame) it goes on a background or cutaway, not over the speaker.
11. **Overlays cannot regrade or move footage.** Moody, spotlight, lean-in, swipe and split-headline are approximated with veils, tints, vignettes and frames drawn over the clip; the real grade or reframe belongs to a Python effect after approval.
12. **One brand colour.** "Red" and "pastel" ideas become accent tints; no new hue.
13. **Neutral defaults.** Text, names, handles and numbers in defaults are placeholders (`Your name`, `@yourhandle`, round figures), never a real creator's or the owner's data; picture slots draw nothing without an `image` prop.
14. **Check on real footage before sending.** A still on a grey backdrop does not prove face clearance: render over the actual clip and look.

## Text cards

- No drawn filler (stand-in people, scenery, strips or panels behind words). A card is type on a clean surface.
- When a card needs a person, use `portrait()` from kit.js: the owner's picture when given, else the sample presenter.
