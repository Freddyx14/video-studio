# pointer-paid-free: "this costs 20, but this is free"

A talking-head comparison of paid tools and their free replacements. For each pair, two tiles sit above the speaker's
head. The speaker points at each one, and the tile comes into focus on the word.

| When | Above the head, left | Above the head, right |
|---|---|---|
| A round starts | the paid tool under a red PAID, blurred | the free tool under a green FREE, blurred |
| "This costs 20 a month…" | sharpens: logo, name and "$20/mo" | still blurred |
| "…but this is free" | stays | sharpens: logo, name and "$0" |
| The next round | a new blurred pair, same place | |
| Closing ask (optional) | the ask as white tabs | |

There are no captions: the tiles carry the names and the prices. It is the two-tile sibling of
[pointer-bad-good-great](../pointer-bad-good-great/) and draws with the same kit (`ui/bad-good-great`).

```sh
cp templates/pointer-paid-free/example.json my-swaps.json     # fill it in
npm run template pointer-paid-free my-swaps.json my-swaps
npm run frames my-swaps 1 3 6 -- --sheet                      # check the layout
npm run make my-swaps -- --scale 1
```

## The script it expects

1. **Opening line** (optional, about 2.5 s): "Stop paying for subscriptions you barely use." The first pair is already
   up, blurred, while it is said.
2. **Each round**, about 3 to 4 s, one sentence per pair: "This costs 20 a month" with a point up to the left tile,
   "but this is free" with a point up to the right one. The tools do not have to be named aloud: the tiles name them.
3. **Closing ask**, about 4 s ("follow and comment FREE and I'll DM you the list"). Optional.

A tile is placed by what is heard: the paid one by its price ("$20/mo" by "20"), the free one by the word "free". It
sharpens on the pointing word that opens the phrase ("**this** costs 20", "but **this** is free"), which is when the
hand goes up; when there is no such word, on the price or on "free" itself. When a price is not heard right, the build
stops and prints the words with their times: give that tile `"at"` (seconds) or `"says"` (the word that is said).

The script may also say all the prices first and the free tools after ("this costs 20, 99, 30 … but these are free");
then give every tile its `"at"`, since one sentence no longer holds one pair.

## Recording

The tiles end at y 628, a third of the way down the frame. Record with the phone far enough back that the top of your
hair is below that, with your hands free to point up at the two spots (x 285 and 795). A head that sits higher is
lowered by the build (up to 260 px), and it says so; it works, but the bottom of the picture is cut off.

## What you supply

- Per round: the `paid` tool (`name`, `price` as it should read, `picture`) and the `free` one (`name`, `picture`).
  The price is required and never guessed; the free tile reads "$0" unless you give it a `price`.
- `pictures` in place of `picture` for two tools used together: both logos with a plus between them.
- A logo only if you may show it; square works best. Without a picture the tile shows the name's first letter.
- `topic` on a round, only when it adds something ("For Coding?"): a white pill on the chest for that round.

## The rules

- **Two places, never moved.** PAID on the left, FREE on the right. Every round uses the same two spots, so the eye
  learns where to look.
- **Blurred until pointed at.** Both tiles are on screen from the round's first frame, out of focus: logo, name and
  price. Each sharpens in 0.2 s with a small swell, two frames before its word (`LEAD` in `build.mjs`, 0.07 s).
- **The price is the point.** It is the largest thing in the tile, in the side's colour: red for what it costs, green
  for "$0".
- **Hard cuts between rounds.** The pair swaps in one frame, in the pause before its sentence (at most 0.45 s before
  the speaker points, `HOLD` in `build.mjs`), never over the end of the sentence before.
- **The face is never covered.** The tiles sit above the hair; the optional pill on the chest.
- **True prices.** A price on a tile is one the speaker says or the user gave. None is invented.
- **Pace.** About 3.5 s a round; five rounds, an opening line and a closing ask make a 25 s video.
