# reaction-demo: reaction, the app at work, the result

A short with no voice-over. It sells a tool by showing it, in four beats:

| Beat | Length | Picture | Words on screen |
|---|---|---|---|
| Reaction | about 3 s | you, reacting to your phone or screen | one plain line above your head |
| The app at work | 5 to 8 s | screen recordings, sped up: the input, the request, the tool working | none (or a `label` per step) |
| The result | 5 to 6 s | the finished thing, jumping through its best moments | a label above it ("the result:") |
| Closing ask (optional) | last 2.5 s | the result keeps playing | one line under it |

```sh
cp templates/reaction-demo/example.json my-demo.json     # fill it in
npm run template reaction-demo my-demo.json my-demo
npm run frames my-demo 1 5 9 13 -- --sheet               # check the layout
npm run make my-demo -- --scale 1
```

## What you supply

- `reaction.clip`: a few seconds of you, not talking, visibly reacting (looking at the phone, eyebrows up). Leave
  space above your head for the line; without it the line goes under your chin and the build says so.
- `demo`: one entry per step, each a stretch (`start` to `end`, seconds) of a screen recording and how long it may
  take on screen (`seconds`). Three steps read well: what goes in, the request being typed, the tool working.
- `outcome.clip`: the finished video, and `moments`: the seconds worth showing. Pick the ones with the most on
  screen (titles, graphics, a face mid-expression), spread over the whole video. Six evenly spread ones are used
  without a list.
- `music` (optional): a track you may use. Without it only the reaction has sound; add the sound in the app when
  you post.

A phone recording fills the frame. A desktop recording is wide, so it is shown whole in a window on a dark backdrop,
where small text is hard to read: give that step a `crop` (`{x, y, width, height}` as 0..1 of the picture) around the
part that matters, and `"fit": "fill"` if the crop is tall enough to fill the frame.

## The rules

- **No voice, no captions.** The picture explains itself; the two or three lines of text carry the claim.
- **Hard cuts.** Every change takes one frame: no slide, fade or zoom.
- **The reaction is short.** About 3 s, one line, on screen from the first frame. The line states the verdict, not
  the topic.
- **The demo is sped up, never skipped.** Each step plays its whole stretch faster, so the viewer sees the real
  thing happen: 1 to 3.5 s a step.
- **Typing is the centre.** The step where the request is typed gets the most time, so it can be read.
- **The result is labelled.** The label lands on the same frame as the first moment of the result and stays.
- **The result moves.** A new moment about every 0.8 s, each from a different part of the finished video.
- **The face is never covered.** The reaction's line sits above the head.
- **Length.** 12 to 18 s in all.
