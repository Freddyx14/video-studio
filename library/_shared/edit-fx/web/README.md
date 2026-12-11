# Web edit effects

Designed looks built in HTML and SVG, layered with the person: a back layer behind her (huge type, rays, charts), her
cut-out with a soft shadow, and a front layer under her face (cards, labels, panels). Every piece enters with motion:
overshoot, letters that slam in, words that rise out of a mask, lines that draw on, mono labels that type on. One file per
effect, `<name>.js`, registered by `library/_shared/edit_fx.py` like the other edit effects, so a storyboard uses them the
same way (`"effects": [{"name": "myth_marker", "at": 2, "seconds": 3.4, "where": "all", "amount": 1, "props": {"word": "MYTH"}}]`)
and people ask for them in plain words. Original work.

## How a frame is made
The same bridge as the 3D effects (`edit3d.py` and `../3d/server.mjs`), opening `page.html` here instead. Per frame Python
writes the shot and the person cut-out (lighting.py's segmenter) and where the face is; the page seeks the look's GSAP
timeline to the frame's time, and the screenshot is the frame.

Layers, back to front: `#room` (the shot) → `#grade` → `#behind` → `#shadow` (the cut-out, black and blurred) → `#person` →
`#lift > #front` → grain.

**Framing.** Looks are laid out for a medium shot: head top about y 500, chin above about y 1175, at 1080x1920. The back
layer sits in y 240-640 (partly hidden by the head, on purpose), the front layer in y 1200-1500, both inside x 60-940.
In a closer shot `#lift` slides the front layer down just under the chin (at most 360 px), so its words never sit on the
face. `frontTop` (default 1200) is the top of the look's front content.

## An effect file
```js
StageWeb.define("myth_marker", {
  duration: 3.4,                         // the effect's own clock; progress 0..1 of the storyboard effect maps onto all of it
  frontTop: 1222,                        // optional: where the front layer's content starts (default 1200)
  css: "#word .ch{...}",                 // optional, this look's own styles
  defaults: { word: "MYTH", fact: "Rhythm beats" },   // every option, with its default; props override them
  grade: (V, H) => `...`,                // optional: HTML over the room, under everything else (fades, glows)
  behind: (V, H) => `...`,               // HTML of the back layer
  front: (V, H) => `...`,                // HTML of the front layer
  anim(tl, V, H) { tl.from("#word .ch", {...}, 0); },  // a GSAP timeline, t=0 = the effect's first frame
});
```
- **Every option goes through `H.esc()`** (or `H.letters()`, which escapes each letter) before it is put in HTML: options come
  from storyboards written by people and agents. Never put an option into a `style`, a URL or an attribute.
- Never name an option `label`, `seconds` or `fps`: the pipeline uses those (`label` is drawn as the chip at the foot).
- `H.letters(word, cls)` = one `<span class="cls">` per letter. Class `sw` on an element splits its words (each rises out of
  its own mask, as `.wi`; a child with `data-keep` stays whole); class `sc` splits letters (`.ci`).
- Shared classes (`base.css`): `abs`, `full`, `mono` (JetBrains Mono caps), `cond` (Archivo condensed black), `serif`
  (Fraunces italic), `hand` (Caveat), `glass`, `glass-dark`, `low` (dark bottom fade), `shadowtext`, `draw`
  (`stroke-dasharray:1100`, for `strokeDashoffset` draw-ons).
- GSAP ignores CSS `transform-origin` on SVG elements: put `transformOrigin` in the tween.
- Ids are global to the page: prefix nothing, but never reuse the page's own (`room`, `grade`, `behind`, `shadow`, `person`,
  `lift`, `front`, `root`, `fxcss`).
- Fonts only from `library/themes/*/fonts/files/` (the ones in `base.css`; add a `@font-face` in `css` for another).
- Deterministic: no `Math.random`, `Date`, timers or video; everything is a function of the timeline's time.
- No network, no CDN, no extra libraries: GSAP 3.12.5 core (global `gsap`) only.

## Working on one
`python library/_shared/edit-fx/web/shot.py NAME [t ...] --start FRAME [--props '{"word":"HI"}'] [--full] [--out DIR]`
writes a labelled sheet of stills on the sample clip (`library/_shared/sample/clip.mp4`, a close-up, 10.4 s).
A still takes about a second.

## Quality bar
- Built in front of the viewer: something moves within 0.1 s, the main hit lands by about 1.3 s, everything has settled
  by 2.2 s, and the slow push keeps it alive to the end. Every element has an entrance: never just appearing.
- Overshoot (`back.out`, `elastic.out`) on things that land; letters slam, words rise, lines draw on, labels type on.
- The face stays clear: words behind the head or under the chin, never on the face.
- Words inside x 60-940, y 240-1500, spelled right, at least 20 px for labels and 44 px for lines meant to be read.
- No brands or trademarks, no real people's names. Numbers and names in the defaults are neutral placeholders.
