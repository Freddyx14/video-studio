# 3D edit effects

Real three.js objects that share the room with the person: in front of the body, behind the hair, throwing shadows on both.
One file per effect, `<name>.js`, registered by `library/_shared/edit_fx.py` like the other edit effects, so a storyboard
uses them the same way (`"effects": [{"name": "claw_machine", "at": 4, "seconds": 3.7, "where": "all", "amount": 1, "props": {"word": "PICK ME"}}]`)
and people ask for them in plain words. Original work.

## How a frame is made
`edit3d.py` (Python, the effect function) starts `server.mjs` once per process. That opens `page.html` in the headless browser
(the GPU when there is one; `EDIT3D_GL=swiftshader` forces software). Per frame Python writes the shot, the person cut-out (lighting.py's
segmenter), a small matte and the room with the person filled in, plus where the face is; the page draws, and the screenshot is the frame.
`server.mjs` hands those pictures to its own page only (each request carries a key no other program has), and it quits, browser
included, as soon as the render that started it is done, stopped or gone.

Layers, back to front: `#room` (the shot, or the empty room with `room: "plate"`) → `#back` (3D with z<0) → `#clip > #personWrap > #person`
(the cut-out) → `#front` (3D with z>0), all inside `#shake`. An object that crosses z=0 is cut exactly there.

## An effect file
```js
Stage3D.define("claw_machine", {
  duration: 3.7,                       // the effect's own clock; progress 0..1 of the storyboard effect maps onto all of it
  room: "plate",                       // "frame" (default): the shot; "plate": the room without the person (when the person moves or shrinks)
  fonts: [["Titan One", "../../../themes/comic/fonts/files/TitanOne-Regular.ttf"]],
  css: "#clip{clip-path:inset(0 98px 0 102px)}",      // optional, for the page's own layers
  defaults: { word: "PICK ME", cabinet: "#D8321C" },  // every option, with its default; props override them
  setup(V, M) {                        // V = defaults + props. Return the stage options:
    return { fov: 40, light: [-6, 9.5, 16], samples: (t) => 3, build(S) {...}, update(t, S) {...}, after(t, S) {...} };
  },
});
```
- `build(S)` once per effect and props: geometry, materials, simulations. Must not depend on the footage.
- `update(t, S)` and `after(t, S)`: a pure function of t and `S.head` (no Math.random, no Date, no timers: `M.rng(seed)`, `M.hash`).
- `S.head` = this frame's face: `{x, y}` centre, `top` (top of the head), `w`, `h` (px, 1080x1920). Only the current frame is known: there is
  no head track over time. Things that follow the head use it directly; lags and anticipation are animated in t, not read from other frames.
- `S.footage.tex` = this frame as a texture (shards, screens). `S.mask` = the matte texture.
- `S.at(px, py, z)`, `S.sizeAt(z)`, `S.px(v)`, `S.movePerson(px, py, angle, dx, dy, scale)`, `S.catcher(w, h, opacity)`, `S.wall`, `S.person`,
  `S.personReceiver`, `S.key` (light), `S.R` (renderer), `S.scene`: as in stage3d.js. Units: at z=0, 1 unit = 100 px, origin = screen centre, y up.
- Helpers: `Stage3D.roundedBox`, `canvasTex`, `puffGeometry`, `M.spring`, `M.ring`, `M.outBack`, `M.smooth`, ... (stage3d.js).
- Words and colours are options in `defaults`. Fonts only from `library/themes/*/fonts/files/` (paths relative to this folder); the third item of a
  fonts entry is a weight range ("100 900") or FontFace descriptors ({weight, stretch}).
- An option reaches the page as one short line of text, whatever the storyboard held (`edit3d.py`): at most 80 characters, a number as its
  text, a list as its lines joined; an empty one, null or an object is left out, so the default is drawn. A word can still hold a space or
  be longer than the scene has room for: draw a gap for the space, and let a word that does not fit fail rather than draw nothing.
- Reflections: the stage lights glossy things with this frame's room. An effect that sets its own `S.scene.environment` in build() keeps it.
- No network, no CDN, no extra libraries: three.js r160 core (global `THREE`) only.

## Working on one
`python library/_shared/edit-fx/3d/shot.py NAME 0.1 0.6 1.2 1.75 2.2 2.7 3.0 3.5 --start FRAME [--props '{"word":"HI"}'] [--full] [--out DIR]`
writes a labelled sheet of stills on the sample clip (`library/_shared/sample/clip.mp4`, 540x960, 10.4 s, scaled to 1080x1920).
`--start` = the clip frame the effect starts on. A still takes about a second on a GPU.

## Quality bar
- A real object standing in that room: bevelled edges, believable scale, surface detail, contact shadows, objects both behind AND in front.
- The person stays recognisable: the face is visible and uncovered from 1.9 s on (a quick pass in front is fine).
- Words: inside x 60-960, y 220-1500, at least 90 px high, spelled right, a 3D thing in the scene (embossed, printed, inflated).
- Big hit at 1.70 s, second hit at 2.62 s, small hits at 2.16 and 3.07; something 3D already at t=0; never frozen, never blank.
- Physical motion: anticipation, weight, overshoot, squash, settling; motion blur (`samples`) when fast.
- No brands or trademarks (no real logos except the nine platform icons drawn in domino_platforms), no invented numbers.
