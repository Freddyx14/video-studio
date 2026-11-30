# watchlist: "videos to watch" listicle

A talking-head list of recommended videos. One **media window** sits under the speaker for the whole video:

| When | In the window | Above the head |
|---|---|---|
| Hook (until the first number is spoken) | a short clip, looping | the title, two lines |
| Each item | that video's card: thumbnail, title, channel line | nothing (or the item's `label` as a tab) |
| Closing ask | the hook clip again | the title again (or `cta.lines` as tabs) |

Captions run **inside the window**, two or three words at a time, so the eye stays in one place.

```sh
cp templates/watchlist/example.json my-watchlist.json     # fill it in
npm run template watchlist my-watchlist.json my-watchlist
npm run frames my-watchlist 1 5 12 -- --sheet             # check the layout
npm run make my-watchlist -- --scale 1
```

## The script it expects

1. **Hook**, about 2.5 s: the promise in one line ("5 videos to watch this weekend").
2. **Each item**, about 5 s: the number, then the video's exact title, then one benefit line that starts "The video that…".
3. **Closing ask**, about 3 s ("save these for later and follow for more"). Optional.

The number word is what places each card, so say it clearly and on its own. When it is not heard right, the build stops and
prints the words with their times: give that item `"at"` (seconds) or `"says"` (the word that opens it).

## Recording

The window starts at y 930, just under the middle of the frame. Record with the phone far enough back that your head is
about a quarter of the frame's height and your chin is above the middle. Footage shot tighter than that cannot sit above
the window, so the build puts the clip in a smaller window of its own and says so; it works, but it is not the look.

## What you supply

- `hook.clip`: any few seconds of moving picture (it is cropped to the window and looped). Motion matters here: see below.
- Per item: the `thumbnail` picture and the `title`, `channel`, `views`, `age` and `duration` as YouTube shows them
  (copy them from the video's page; never invent numbers). `avatar` is the channel's picture; without it the card
  draws a disc with the channel's initial.

## The rules

- **One window, one place.** The hook clip and the cards share the same box (x 70 to 1010, top at y 930). The face is
  never covered.
- **Hard cuts.** Every swap takes exactly one frame: no slide, fade or scale.
- **The card leads the voice.** A card lands two frames before its number is spoken (`LEAD` in `build.mjs`, 0.07 s).
- **The window is never empty.** A card stays until the next one replaces it.
- **Captions inside the window**, centred on it, sentence case, semi-bold white with a thin black outline; each phrase appears whole, with no fade.
- **The title** is on screen from frame 0 to the first card, and again over the closing ask.
- **The hook picture moves.** A still there reads as a screenshot; a clip that keeps changing holds the eye. That is why
  the hook takes a clip rather than a picture.
- **Pace.** About 5 s an item (4.5 to 7 s).

The quality check warns that the card's text sits low in the frame (under the app's caption). That is where this format
puts it; raise the window with `"window": {"y": 880}` if the title line must stay fully clear.
