# pointer-bad-good-great: "bad, good, great" ranking

A talking-head ranking. For each question, three tiles sit above the speaker's head. The speaker points at each one
and names it, and the tile comes into focus on the word.

| When | Above the head | On the chest |
|---|---|---|
| A round starts | three tiles under BAD, GOOD, GREAT, all blurred | the question on a white pill ("For Writing?") |
| The speaker names the bad one | the left tile sharpens, with its name | the pill stays |
| …the good one, then the great one | the middle tile, then the right one | the pill stays |
| The next round | three new blurred tiles, same place | the next question |
| Closing ask (optional) | the ask as white tabs | nothing |

There are no captions: the pill and the tiles carry the words.

```sh
cp templates/pointer-bad-good-great/example.json my-ranking.json     # fill it in
npm run template pointer-bad-good-great my-ranking.json my-ranking
npm run frames my-ranking 1 3 6 -- --sheet                           # check the layout
npm run make my-ranking -- --scale 1
```

## The script it expects

1. **Each round**, about 4.5 s: the question in three words or fewer ("For writing?"), then the three names, bad to
   great, each with a point: left hand up to the left tile, a finger to the middle one, right hand to the right one.
2. **Closing ask**, about 3 s ("follow and comment TOOLS and I'll DM you"). Optional.

No hook line is needed: three blurred tiles under BAD, GOOD and GREAT on the first frame are the hook. The viewer waits
to see each one.

Each tile is placed by its name being heard, so say the names clearly. When one is not heard right, the build stops and
prints the words with their times: give that tile `"at"` (seconds) or `"says"` (the word that is said).

## Recording

The tiles end at y 650, a third of the way down the frame. Record with the phone far enough back that the top of your
hair is below that and your chin is above y 1250 (the question sits under it), with your hands free to point up at the
three spots. A head that sits higher gets a row fitted to it: the row is raised to the app's top bar and the tiles
are made smaller (down to 208), and only what is still missing lowers the picture (up to 260 px); the build says what
it did. It works, but the tiles are smaller than in the reference.

## The reference

![The reel this template follows](reference.jpg)

`reference.jpg` is a frame of the reel this template follows. Put a frame of your video beside it before you ask for
approval (`frames`, then look at both). What to compare, measured on the reference at 1080x1920:

| | Reference | Why |
|---|---|---|
| Tiles | 292 px wide, 40 px apart, the middle one 60 px higher | they fill the width; the logos are read at a glance |
| Logo in its tile | two thirds of the tile, no empty border | the build cuts a logo file's empty border away for this |
| Name | heavy capitals, a tenth of the tile high | |
| Top of the hair | y 630, right under the tiles (they end at y 600) | this is what makes room for tiles that size |
| Chin | y 1300 | |
| Question pill | on the chest, 120 px or more under the chin | never close under the chin |

The tiles can only be as large as the space above the hair. With the hair at y 630 they are full size; with the hair at
y 500 they come out near 220. To get the reference's size, record with the phone further back or lower.

## What you supply

- Per round: the `topic` and three `tiers` in the order bad, good, great.
- Per tile: the `name` and a `picture` (square works best; a logo only if you may show it). Without a picture the tile
  shows the name's first letter on the rank's colour.

## The rules

- **Three places, never moved.** BAD on the left, GOOD in the middle and raised, GREAT on the right. Every round uses
  the same three spots, so the eye learns where to look.
- **Blurred until named.** All three tiles are on screen from the round's first frame, out of focus. Each sharpens in
  0.2 s, two frames before its name is spoken (`LEAD` in `build.mjs`, 0.07 s). The blur is the hook: it shows that an
  answer is coming.
- **Hard cuts between rounds.** The row and the pill swap in one frame.
- **The question stays.** The pill is up for the whole round.
- **The face is never covered.** The row sits above the hair, the pill on the chest.
- **Pace.** About 4.5 s a round (3.5 to 6 s); five or six rounds make a 30 s video.
